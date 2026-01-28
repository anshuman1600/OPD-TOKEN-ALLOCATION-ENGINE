// Token Controller - Handles all token-related API requests
const tokenService = require('../services/TokenAllocationService');
const db = require('../services/DatabaseService');

const tokenController = {
    
    // Allocate a new token
    allocateToken: (req, res) => {
        const { patientId, patientName, doctorId, slotId, source } = req.body;

        // Validation
        if (!patientId || !patientName || !doctorId || !slotId || !source) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: patientId, patientName, doctorId, slotId, source'
            });
        }

        const result = tokenService.allocateToken(patientId, patientName, doctorId, slotId, source);
        
        if (result.success) {
            return res.status(201).json(result);
        } else {
            return res.status(400).json(result);
        }
    },

    // Get all tokens
    getAllTokens: (req, res) => {
        const tokens = db.getAllTokens();
        res.json({
            success: true,
            count: tokens.length,
            tokens: tokens
        });
    },

    // Get token by ID
    getTokenById: (req, res) => {
        const { tokenId } = req.params;
        const token = db.getTokenById(tokenId);

        if (!token) {
            return res.status(404).json({
                success: false,
                message: 'Token not found'
            });
        }

        res.json({
            success: true,
            token: token
        });
    },

    // Get tokens by patient ID
    getTokensByPatient: (req, res) => {
        const { patientId } = req.params;
        const tokens = db.getTokensByPatient(patientId);

        res.json({
            success: true,
            count: tokens.length,
            tokens: tokens
        });
    },

    // Cancel a token
    cancelToken: (req, res) => {
        const { tokenId } = req.params;
        const { reason } = req.body;

        const result = tokenService.cancelToken(tokenId, reason);

        if (result.success) {
            return res.json(result);
        } else {
            return res.status(400).json(result);
        }
    },

    // Update token status (completed, no-show)
    updateTokenStatus: (req, res) => {
        const { tokenId } = req.params;
        const { status } = req.body;

        const validStatuses = ['allocated', 'completed', 'cancelled', 'no-show'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Valid values: allocated, completed, cancelled, no-show'
            });
        }

        const token = db.updateToken(tokenId, { status });

        if (!token) {
            return res.status(404).json({
                success: false,
                message: 'Token not found'
            });
        }

        res.json({
            success: true,
            message: 'Token status updated',
            token: token
        });
    }
};

module.exports = tokenController;
