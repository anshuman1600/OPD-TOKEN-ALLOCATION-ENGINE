// Slot Controller - Handles slot-related API requests
const tokenService = require('../services/TokenAllocationService');
const db = require('../services/DatabaseService');

const slotController = {
    
    // Get all slots
    getAllSlots: (req, res) => {
        const slots = db.getAllSlots();
        res.json({
            success: true,
            count: slots.length,
            slots: slots
        });
    },

    // Get slot by ID
    getSlotById: (req, res) => {
        const { slotId } = req.params;
        const slot = db.getSlotById(slotId);

        if (!slot) {
            return res.status(404).json({
                success: false,
                message: 'Slot not found'
            });
        }

        res.json({
            success: true,
            slot: slot
        });
    },

    // Get slots by doctor
    getSlotsByDoctor: (req, res) => {
        const { doctorId } = req.params;
        const slots = db.getSlotsByDoctor(doctorId);

        res.json({
            success: true,
            count: slots.length,
            doctorId: doctorId,
            slots: slots
        });
    },

    // Get slot availability
    getSlotAvailability: (req, res) => {
        const { slotId } = req.params;
        const availability = tokenService.getSlotAvailability(slotId);

        if (!availability) {
            return res.status(404).json({
                success: false,
                message: 'Slot not found'
            });
        }

        res.json({
            success: true,
            availability: availability
        });
    },

    // Get tokens in a slot
    getTokensInSlot: (req, res) => {
        const { slotId } = req.params;
        const slot = db.getSlotById(slotId);

        if (!slot) {
            return res.status(404).json({
                success: false,
                message: 'Slot not found'
            });
        }

        const tokens = db.getTokensBySlot(slotId);

        res.json({
            success: true,
            slotId: slotId,
            count: tokens.length,
            tokens: tokens
        });
    },

    // Update slot status (delay, cancel, reactivate)
    updateSlotStatus: (req, res) => {
        const { slotId } = req.params;
        const { status, reason } = req.body;

        const validStatuses = ['active', 'delayed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Valid values: active, delayed, cancelled'
            });
        }

        const slot = db.updateSlot(slotId, { status });

        if (!slot) {
            return res.status(404).json({
                success: false,
                message: 'Slot not found'
            });
        }

        // If status changed to delayed or cancelled, trigger reallocation
        let reallocationResult = null;
        if (status === 'delayed') {
            reallocationResult = tokenService.reallocateTokens(slotId, 'delay');
        } else if (status === 'cancelled') {
            reallocationResult = tokenService.reallocateTokens(slotId, 'slot_cancelled');
        }

        res.json({
            success: true,
            message: 'Slot status updated',
            slot: slot,
            reallocation: reallocationResult
        });
    },

    // Handle emergency addition
    addEmergencyToken: (req, res) => {
        const { slotId } = req.params;
        const { patientId, patientName, doctorId } = req.body;

        if (!patientId || !patientName || !doctorId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: patientId, patientName, doctorId'
            });
        }

        const slot = db.getSlotById(slotId);
        if (!slot) {
            return res.status(404).json({
                success: false,
                message: 'Slot not found'
            });
        }

        // If slot is full, reallocate lowest priority
        if (!slot.hasCapacity()) {
            const reallocationResult = tokenService.reallocateTokens(
                slotId, 
                'emergency_addition',
                { emergencyPatient: { patientId, patientName } }
            );

            if (!reallocationResult.success) {
                return res.status(400).json(reallocationResult);
            }
        }

        // Allocate emergency token with priority source
        const result = tokenService.allocateToken(patientId, patientName, doctorId, slotId, 'priority');

        if (result.success) {
            return res.status(201).json({
                ...result,
                message: 'Emergency token allocated successfully'
            });
        } else {
            return res.status(400).json(result);
        }
    }
};

module.exports = slotController;
