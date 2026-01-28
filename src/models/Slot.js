// Slot Model
class Slot {
    constructor(id, doctorId, startTime, endTime, maxCapacity) {
        this.id = id;
        this.doctorId = doctorId;
        this.startTime = startTime; // "09:00"
        this.endTime = endTime;     // "10:00"
        this.maxCapacity = maxCapacity || 10;
        this.allocated = {
            online: 0,
            walkin: 0,
            priority: 0,
            followup: 0
        };
        this.tokens = []; // Array of token objects
        this.status = 'active'; // active, delayed, cancelled
    }

    getCurrentCount() {
        return this.tokens.filter(t => t.status !== 'cancelled').length;
    }

    getAvailableCapacity() {
        return this.maxCapacity - this.getCurrentCount();
    }

    hasCapacity() {
        return this.getAvailableCapacity() > 0;
    }
}

module.exports = Slot;
