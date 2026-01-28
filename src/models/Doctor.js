// Doctor Model
class Doctor {
    constructor(id, name, specialization, slots) {
        this.id = id;
        this.name = name;
        this.specialization = specialization;
        this.slots = slots || []; // Array of time slots
    }
}

module.exports = Doctor;
