// In-Memory Database Service (Simple Storage)
const Doctor = require('../models/Doctor');
const Slot = require('../models/Slot');
const Token = require('../models/Token');

class DatabaseService {
    constructor() {
        this.doctors = [];
        this.slots = [];
        this.tokens = [];
        this.initializeSampleData();
    }

    // Initialize sample doctors and slots
    initializeSampleData() {
        // Create 3 doctors
        const doctor1 = new Doctor('DR001', 'Dr. Sharma', 'Cardiologist');
        const doctor2 = new Doctor('DR002', 'Dr. Verma', 'Orthopedic');
        const doctor3 = new Doctor('DR003', 'Dr. Patel', 'General Physician');

        this.doctors = [doctor1, doctor2, doctor3];

        // Create slots for each doctor (9 AM to 12 PM)
        const timeSlots = [
            { start: '09:00', end: '10:00' },
            { start: '10:00', end: '11:00' },
            { start: '11:00', end: '12:00' }
        ];

        let slotId = 1;
        this.doctors.forEach(doctor => {
            timeSlots.forEach(time => {
                const slot = new Slot(
                    `SLOT${slotId++}`,
                    doctor.id,
                    time.start,
                    time.end,
                    10 // max capacity
                );
                this.slots.push(slot);
            });
        });

        console.log('✅ Sample data initialized: 3 doctors, 9 slots');
    }

    // Doctor Methods
    getAllDoctors() {
        return this.doctors;
    }

    getDoctorById(doctorId) {
        return this.doctors.find(d => d.id === doctorId);
    }

    // Slot Methods
    getAllSlots() {
        return this.slots;
    }

    getSlotById(slotId) {
        return this.slots.find(s => s.id === slotId);
    }

    getSlotsByDoctor(doctorId) {
        return this.slots.filter(s => s.doctorId === doctorId);
    }

    updateSlot(slotId, updates) {
        const slot = this.getSlotById(slotId);
        if (slot) {
            Object.assign(slot, updates);
        }
        return slot;
    }

    // Token Methods
    getAllTokens() {
        return this.tokens;
    }

    getTokenById(tokenId) {
        return this.tokens.find(t => t.id === tokenId);
    }

    getTokensBySlot(slotId) {
        return this.tokens.filter(t => t.slotId === slotId);
    }

    getTokensByPatient(patientId) {
        return this.tokens.filter(t => t.patientId === patientId);
    }

    addToken(token) {
        this.tokens.push(token);
        return token;
    }

    updateToken(tokenId, updates) {
        const token = this.getTokenById(tokenId);
        if (token) {
            Object.assign(token, updates);
            token.updatedAt = new Date();
        }
        return token;
    }

    deleteToken(tokenId) {
        const index = this.tokens.findIndex(t => t.id === tokenId);
        if (index !== -1) {
            this.tokens.splice(index, 1);
            return true;
        }
        return false;
    }

    // Statistics
    getStats() {
        return {
            totalDoctors: this.doctors.length,
            totalSlots: this.slots.length,
            totalTokens: this.tokens.length,
            activeTokens: this.tokens.filter(t => t.status === 'allocated').length,
            cancelledTokens: this.tokens.filter(t => t.status === 'cancelled').length
        };
    }
}

// Export singleton instance
module.exports = new DatabaseService();
