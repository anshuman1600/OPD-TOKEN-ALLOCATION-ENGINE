// Controller Index - Export all controllers
const tokenController = require('./tokenController');
const slotController = require('./slotController');
const doctorController = require('./doctorController');
const statsController = require('./statsController');

module.exports = {
    tokenController,
    slotController,
    doctorController,
    statsController
};