// Token Allocation Algorithm Service
const { v4: uuidv4 } = require('uuid');
const Token = require('../models/Token');
const db = require('./DatabaseService');

class TokenAllocationService {
    
    // Priority levels for different sources
    getPriority(source) {
        const priorities = {
            'priority': 100,    // Paid priority - highest
            'followup': 80,     // Follow-up patients
            'online': 50,       // Online bookings
            'walkin': 30        // Walk-in - lowest
        };
        return priorities[source] || 0;
    }

    // Allocate token to a slot
    allocateToken(patientId, patientName, doctorId, slotId, source) {
        try {
            // Validate doctor exists
            const doctor = db.getDoctorById(doctorId);
            if (!doctor) {
                throw new Error('Doctor not found');
            }

            // Validate slot exists
            const slot = db.getSlotById(slotId);
            if (!slot) {
                throw new Error('Slot not found');
            }

            // Check if slot belongs to doctor
            if (slot.doctorId !== doctorId) {
                throw new Error('Slot does not belong to this doctor');
            }

            // Check slot status
            if (slot.status === 'cancelled') {
                throw new Error('Slot is cancelled');
            }

            // Check capacity
            if (!slot.hasCapacity()) {
                throw new Error('Slot is full. No capacity available.');
            }

            // Validate source
            const validSources = ['online', 'walkin', 'priority', 'followup'];
            if (!validSources.includes(source)) {
                throw new Error('Invalid token source');
            }

            // Create token
            const tokenId = uuidv4();
            const priority = this.getPriority(source);
            const token = new Token(tokenId, patientId, patientName, doctorId, slotId, source, priority);

            // Generate token number
            const existingTokens = db.getTokensBySlot(slotId);
            token.tokenNumber = existingTokens.length + 1;

            // Add token to database
            db.addToken(token);

            // Update slot allocation count
            slot.allocated[source] = (slot.allocated[source] || 0) + 1;
            slot.tokens.push(token);

            return {
                success: true,
                token: token,
                message: 'Token allocated successfully'
            };

        } catch (error) {
            return {
                success: false,
                message: error.message
            };
        }
    }

    // Cancel a token
    cancelToken(tokenId, reason = '') {
        try {
            const token = db.getTokenById(tokenId);
            if (!token) {
                throw new Error('Token not found');
            }

            if (token.status === 'cancelled') {
                throw new Error('Token already cancelled');
            }

            // Update token status
            token.status = 'cancelled';
            token.updatedAt = new Date();

            // Update slot allocation
            const slot = db.getSlotById(token.slotId);
            if (slot) {
                slot.allocated[token.source] = Math.max(0, slot.allocated[token.source] - 1);
                // Remove from slot tokens array
                const index = slot.tokens.findIndex(t => t.id === tokenId);
                if (index !== -1) {
                    slot.tokens.splice(index, 1);
                }
            }

            return {
                success: true,
                message: 'Token cancelled successfully',
                token: token
            };

        } catch (error) {
            return {
                success: false,
                message: error.message
            };
        }
    }

    // Reallocate tokens when conditions change (delay, cancellation, emergency)
    reallocateTokens(slotId, reason, adjustments = {}) {
        try {
            const slot = db.getSlotById(slotId);
            if (!slot) {
                throw new Error('Slot not found');
            }

            const affectedTokens = [];
            const reallocatedTokens = [];

            // Handle different scenarios
            if (reason === 'delay') {
                // Doctor is delayed - move tokens to next available slot
                const nextSlot = this.findNextAvailableSlot(slot.doctorId, slot.startTime);
                
                if (nextSlot) {
                    slot.tokens.forEach(token => {
                        // Move token to next slot if it has capacity
                        if (nextSlot.hasCapacity()) {
                            token.slotId = nextSlot.id;
                            token.updatedAt = new Date();
                            nextSlot.tokens.push(token);
                            nextSlot.allocated[token.source]++;
                            reallocatedTokens.push(token);
                        } else {
                            affectedTokens.push(token);
                        }
                    });
                    
                    // Clear original slot
                    slot.tokens = [];
                    slot.status = 'delayed';
                }
            } 
            else if (reason === 'slot_cancelled') {
                // Slot cancelled - try to reallocate all tokens
                slot.status = 'cancelled';
                slot.tokens.forEach(token => {
                    const newSlot = this.findAlternativeSlot(slot.doctorId, token);
                    if (newSlot) {
                        token.slotId = newSlot.id;
                        newSlot.tokens.push(token);
                        newSlot.allocated[token.source]++;
                        reallocatedTokens.push(token);
                    } else {
                        // Cancel token if no alternative
                        token.status = 'cancelled';
                        affectedTokens.push(token);
                    }
                });
                slot.tokens = [];
            }
            else if (reason === 'emergency_addition') {
                // Emergency patient needs to be added - make space by priority
                const lowestPriorityToken = this.findLowestPriorityToken(slot);
                if (lowestPriorityToken && adjustments.emergencyPatient) {
                    // Move lowest priority to next slot
                    const nextSlot = this.findNextAvailableSlot(slot.doctorId, slot.startTime);
                    if (nextSlot && nextSlot.hasCapacity()) {
                        lowestPriorityToken.slotId = nextSlot.id;
                        nextSlot.tokens.push(lowestPriorityToken);
                        nextSlot.allocated[lowestPriorityToken.source]++;
                        
                        // Remove from current slot
                        const index = slot.tokens.findIndex(t => t.id === lowestPriorityToken.id);
                        slot.tokens.splice(index, 1);
                        slot.allocated[lowestPriorityToken.source]--;
                        
                        reallocatedTokens.push(lowestPriorityToken);
                    }
                }
            }

            return {
                success: true,
                message: 'Reallocation completed',
                reallocatedTokens: reallocatedTokens,
                affectedTokens: affectedTokens,
                details: {
                    reason: reason,
                    slotId: slotId,
                    totalRelocated: reallocatedTokens.length,
                    totalAffected: affectedTokens.length
                }
            };

        } catch (error) {
            return {
                success: false,
                message: error.message
            };
        }
    }

    // Find next available slot for the doctor
    findNextAvailableSlot(doctorId, afterTime) {
        const slots = db.getSlotsByDoctor(doctorId);
        return slots
            .filter(s => s.startTime > afterTime && s.hasCapacity() && s.status === 'active')
            .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
    }

    // Find alternative slot (any doctor, same time or later)
    findAlternativeSlot(doctorId, token) {
        const allSlots = db.getAllSlots();
        // Prefer same doctor's other slots
        const sameDoctorSlots = allSlots.filter(s => 
            s.doctorId === doctorId && s.hasCapacity() && s.status === 'active'
        );
        
        if (sameDoctorSlots.length > 0) {
            return sameDoctorSlots[0];
        }

        // Otherwise any available slot
        return allSlots.find(s => s.hasCapacity() && s.status === 'active');
    }

    // Find lowest priority token in a slot
    findLowestPriorityToken(slot) {
        if (slot.tokens.length === 0) return null;
        return slot.tokens.reduce((lowest, current) => 
            current.priority < lowest.priority ? current : lowest
        );
    }

    // Get slot availability
    getSlotAvailability(slotId) {
        const slot = db.getSlotById(slotId);
        if (!slot) {
            return null;
        }

        return {
            slotId: slot.id,
            doctorId: slot.doctorId,
            timeSlot: `${slot.startTime} - ${slot.endTime}`,
            maxCapacity: slot.maxCapacity,
            currentCount: slot.getCurrentCount(),
            availableCapacity: slot.getAvailableCapacity(),
            status: slot.status,
            allocation: slot.allocated
        };
    }
}

module.exports = new TokenAllocationService();
