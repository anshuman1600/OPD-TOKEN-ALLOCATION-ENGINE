// Statistics Controller - Handles analytics and statistics
const db = require('../services/DatabaseService');

const statsController = {
    
    // Get overall statistics
    getOverallStats: (req, res) => {
        const stats = db.getStats();
        
        // Calculate additional metrics
        const tokens = db.getAllTokens();
        const slots = db.getAllSlots();

        const sourceDistribution = {
            online: tokens.filter(t => t.source === 'online').length,
            walkin: tokens.filter(t => t.source === 'walkin').length,
            priority: tokens.filter(t => t.source === 'priority').length,
            followup: tokens.filter(t => t.source === 'followup').length
        };

        const statusDistribution = {
            allocated: tokens.filter(t => t.status === 'allocated').length,
            completed: tokens.filter(t => t.status === 'completed').length,
            cancelled: tokens.filter(t => t.status === 'cancelled').length,
            noShow: tokens.filter(t => t.status === 'no-show').length
        };

        const slotUtilization = slots.map(slot => ({
            slotId: slot.id,
            doctorId: slot.doctorId,
            timeSlot: `${slot.startTime} - ${slot.endTime}`,
            utilizationPercentage: ((slot.getCurrentCount() / slot.maxCapacity) * 100).toFixed(2) + '%',
            currentCount: slot.getCurrentCount(),
            maxCapacity: slot.maxCapacity
        }));

        res.json({
            success: true,
            statistics: {
                overview: stats,
                sourceDistribution: sourceDistribution,
                statusDistribution: statusDistribution,
                slotUtilization: slotUtilization
            }
        });
    },

    // Get doctor-wise statistics
    getDoctorStats: (req, res) => {
        const doctors = db.getAllDoctors();
        
        const doctorStats = doctors.map(doctor => {
            const slots = db.getSlotsByDoctor(doctor.id);
            const totalCapacity = slots.reduce((sum, slot) => sum + slot.maxCapacity, 0);
            const totalAllocated = slots.reduce((sum, slot) => sum + slot.getCurrentCount(), 0);

            return {
                doctorId: doctor.id,
                doctorName: doctor.name,
                specialization: doctor.specialization,
                totalSlots: slots.length,
                totalCapacity: totalCapacity,
                totalAllocated: totalAllocated,
                availableCapacity: totalCapacity - totalAllocated,
                utilizationRate: ((totalAllocated / totalCapacity) * 100).toFixed(2) + '%'
            };
        });

        res.json({
            success: true,
            doctorStatistics: doctorStats
        });
    },

    // Get time-slot-wise statistics
    getTimeSlotStats: (req, res) => {
        const slots = db.getAllSlots();

        // Group by time slots
        const timeSlotGroups = {};
        slots.forEach(slot => {
            const timeKey = `${slot.startTime}-${slot.endTime}`;
            if (!timeSlotGroups[timeKey]) {
                timeSlotGroups[timeKey] = {
                    timeSlot: timeKey,
                    totalCapacity: 0,
                    totalAllocated: 0,
                    slotCount: 0
                };
            }
            timeSlotGroups[timeKey].totalCapacity += slot.maxCapacity;
            timeSlotGroups[timeKey].totalAllocated += slot.getCurrentCount();
            timeSlotGroups[timeKey].slotCount += 1;
        });

        const timeSlotStats = Object.values(timeSlotGroups).map(group => ({
            ...group,
            availableCapacity: group.totalCapacity - group.totalAllocated,
            utilizationRate: ((group.totalAllocated / group.totalCapacity) * 100).toFixed(2) + '%'
        }));

        res.json({
            success: true,
            timeSlotStatistics: timeSlotStats
        });
    }
};

module.exports = statsController;
