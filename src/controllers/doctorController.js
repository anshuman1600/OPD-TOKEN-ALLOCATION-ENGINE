// Doctor Controller - Handles doctor-related API requests
const db = require('../services/DatabaseService');

const doctorController = {
    
    // Get all doctors
    getAllDoctors: (req, res) => {
        const doctors = db.getAllDoctors();
        res.json({
            success: true,
            count: doctors.length,
            doctors: doctors
        });
    },

    // Get doctor by ID
    getDoctorById: (req, res) => {
        const { doctorId } = req.params;
        const doctor = db.getDoctorById(doctorId);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        // Get doctor's slots
        const slots = db.getSlotsByDoctor(doctorId);

        res.json({
            success: true,
            doctor: {
                ...doctor,
                totalSlots: slots.length,
                slots: slots
            }
        });
    },

    // Get doctor's schedule with availability
    getDoctorSchedule: (req, res) => {
        const { doctorId } = req.params;
        const doctor = db.getDoctorById(doctorId);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        const slots = db.getSlotsByDoctor(doctorId);
        
        const schedule = slots.map(slot => ({
            slotId: slot.id,
            timeSlot: `${slot.startTime} - ${slot.endTime}`,
            maxCapacity: slot.maxCapacity,
            currentCount: slot.getCurrentCount(),
            availableCapacity: slot.getAvailableCapacity(),
            status: slot.status,
            allocation: slot.allocated
        }));

        res.json({
            success: true,
            doctor: doctor,
            schedule: schedule
        });
    }
};

module.exports = doctorController;
