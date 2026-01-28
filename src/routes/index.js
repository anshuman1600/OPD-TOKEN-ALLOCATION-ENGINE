const tokenController = require('../controllers/tokenController');
const slotController = require('../controllers/slotController');
const doctorController = require('../controllers/doctorController');
const statsController = require('../controllers/statsController');

module.exports = (app) => {
    
    // Home Route - API Documentation
    app.get('/', (req, res) => {
        res.json({
            message: '🏥 Hospital OPD Token Allocation System',
            version: '1.0.0',
            documentation: '/api-docs',
            endpoints: {
                doctors: '/api/doctors',
                slots: '/api/slots',
                tokens: '/api/tokens',
                statistics: '/api/stats'
            }
        });
    });

    // API Documentation
    app.get('/api-docs', (req, res) => {
        res.json({
            title: 'Hospital OPD Token Allocation API',
            description: 'API for managing OPD token allocation with dynamic slot management',
            baseUrl: 'http://localhost:3000',
            
            endpoints: {
                
                // Doctor Endpoints
                doctors: {
                    'GET /api/doctors': 'Get all doctors',
                    'GET /api/doctors/:doctorId': 'Get doctor by ID',
                    'GET /api/doctors/:doctorId/schedule': 'Get doctor\'s schedule with availability'
                },

                // Slot Endpoints
                slots: {
                    'GET /api/slots': 'Get all slots',
                    'GET /api/slots/:slotId': 'Get slot by ID',
                    'GET /api/slots/:slotId/availability': 'Get slot availability',
                    'GET /api/slots/:slotId/tokens': 'Get all tokens in a slot',
                    'GET /api/doctors/:doctorId/slots': 'Get all slots for a doctor',
                    'PUT /api/slots/:slotId/status': 'Update slot status (delay/cancel)',
                    'POST /api/slots/:slotId/emergency': 'Add emergency token to slot'
                },

                // Token Endpoints
                tokens: {
                    'POST /api/tokens': 'Allocate a new token',
                    'GET /api/tokens': 'Get all tokens',
                    'GET /api/tokens/:tokenId': 'Get token by ID',
                    'GET /api/patients/:patientId/tokens': 'Get tokens by patient ID',
                    'DELETE /api/tokens/:tokenId': 'Cancel a token',
                    'PUT /api/tokens/:tokenId/status': 'Update token status'
                },

                // Statistics Endpoints
                statistics: {
                    'GET /api/stats': 'Get overall statistics',
                    'GET /api/stats/doctors': 'Get doctor-wise statistics',
                    'GET /api/stats/timeslots': 'Get time-slot-wise statistics'
                }
            },

            exampleRequests: {
                allocateToken: {
                    method: 'POST',
                    endpoint: '/api/tokens',
                    body: {
                        patientId: 'P001',
                        patientName: 'Rahul Kumar',
                        doctorId: 'DR001',
                        slotId: 'SLOT1',
                        source: 'online'
                    }
                },
                updateSlotStatus: {
                    method: 'PUT',
                    endpoint: '/api/slots/SLOT1/status',
                    body: {
                        status: 'delayed',
                        reason: 'Doctor running late'
                    }
                }
            }
        });
    });

    // ========== DOCTOR ROUTES ==========
    app.get('/api/doctors', doctorController.getAllDoctors);
    app.get('/api/doctors/:doctorId', doctorController.getDoctorById);
    app.get('/api/doctors/:doctorId/schedule', doctorController.getDoctorSchedule);

    // ========== SLOT ROUTES ==========
    app.get('/api/slots', slotController.getAllSlots);
    app.get('/api/slots/:slotId', slotController.getSlotById);
    app.get('/api/slots/:slotId/availability', slotController.getSlotAvailability);
    app.get('/api/slots/:slotId/tokens', slotController.getTokensInSlot);
    app.get('/api/doctors/:doctorId/slots', slotController.getSlotsByDoctor);
    app.put('/api/slots/:slotId/status', slotController.updateSlotStatus);
    app.post('/api/slots/:slotId/emergency', slotController.addEmergencyToken);

    // ========== TOKEN ROUTES ==========
    app.post('/api/tokens', tokenController.allocateToken);
    app.get('/api/tokens', tokenController.getAllTokens);
    app.get('/api/tokens/:tokenId', tokenController.getTokenById);
    app.get('/api/patients/:patientId/tokens', tokenController.getTokensByPatient);
    app.delete('/api/tokens/:tokenId', tokenController.cancelToken);
    app.put('/api/tokens/:tokenId/status', tokenController.updateTokenStatus);

    // ========== STATISTICS ROUTES ==========
    app.get('/api/stats', statsController.getOverallStats);
    app.get('/api/stats/doctors', statsController.getDoctorStats);
    app.get('/api/stats/timeslots', statsController.getTimeSlotStats);

    // 404 Handler
    app.use((req, res) => {
        res.status(404).json({
            success: false,
            message: 'Endpoint not found',
            availableEndpoints: '/api-docs'
        });
    });
};