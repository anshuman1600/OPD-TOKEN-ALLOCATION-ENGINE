// Token Model
class Token {
    constructor(id, patientId, patientName, doctorId, slotId, source, priority = 0) {
        this.id = id;
        this.patientId = patientId;
        this.patientName = patientName;
        this.doctorId = doctorId;
        this.slotId = slotId;
        this.source = source; // 'online', 'walkin', 'priority', 'followup'
        this.priority = priority; // Higher number = higher priority
        this.status = 'allocated'; // allocated, completed, cancelled, no-show
        this.tokenNumber = null;
        this.allocatedAt = new Date();
        this.updatedAt = new Date();
    }
}

module.exports = Token;
