const express = require('express');
const path = require('path');
const cors = require('cors');
const setRoutes = require('./routes/index');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Serve HTML page
app.get('/ui', (req, res) => {
    res.sendFile(path.join(__dirname, '../views/index.html'));
});

// Routes
setRoutes(app);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        success: false, 
        message: 'Something went wrong!',
        error: err.message 
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`🏥 Hospital OPD Token System is running on http://localhost:${PORT}`);
    console.log(`📊 API Documentation: http://localhost:${PORT}/api-docs`);
    console.log(`🖥️  UI Interface: http://localhost:${PORT}/ui`);
});