const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// Database path
const DB_DIR = 'C:\\Users\\A463444\\Downloads\\my_excel_files';
const DB_PATH = path.join(DB_DIR, 'maintenance.db');

// Ensure database directory exists
if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
    console.log(`✓ Created directory: ${DB_DIR}`);
}

// Initialize SQLite database
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log(`✓ Connected to SQLite database at: ${DB_PATH}`);
        initializeDatabase();
    }
});

// Initialize database tables
function initializeDatabase() {
    db.serialize(() => {
        // Create flats table with new schema
        db.run(`
            CREATE TABLE IF NOT EXISTS flats (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                flatNo TEXT UNIQUE NOT NULL,
                sqft REAL NOT NULL,
                monthlyMaintenance REAL NOT NULL,
                advancePaid REAL DEFAULT 0,
                calculatedAmount REAL DEFAULT 0,
                paymentAdjusted REAL DEFAULT 0,
                toBePaid REAL NOT NULL,
                remainingAmount REAL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) {
                console.error('Error creating flats table:', err.message);
            } else {
                console.log('✓ Flats table ready');
            }
        });

        // Create settings table for logo storage
        db.run(`
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) {
                console.error('Error creating settings table:', err.message);
            } else {
                console.log('✓ Settings table ready');
            }
        });
    });
}

// ============ API ROUTES ============

// Get all flats
app.get('/api/flats', (req, res) => {
    const sql = 'SELECT * FROM flats ORDER BY flatNo ASC';
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('Error fetching flats:', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Add new flat
app.post('/api/flats', (req, res) => {
    const {
        flatNo,
        sqft,
        monthlyMaintenance,
        advancePaid,
        calculatedAmount,
        paymentAdjusted,
        toBePaid,
        remainingAmount
    } = req.body;

    // Validation
    if (!flatNo || !sqft || !monthlyMaintenance || toBePaid === undefined) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const sql = `
        INSERT INTO flats (
            flatNo, sqft, monthlyMaintenance, advancePaid, 
            calculatedAmount, paymentAdjusted, toBePaid, remainingAmount, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
        flatNo,
        sqft,
        monthlyMaintenance,
        advancePaid || 0,
        calculatedAmount || 0,
        paymentAdjusted || 0,
        toBePaid,
        remainingAmount || 0,
        'pending'
    ];

    db.run(sql, params, function (err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(409).json({ error: 'Flat number already exists' });
            }
            console.error('Error adding flat:', err.message);
            return res.status(500).json({ error: err.message });
        }

        // Return the newly created flat
        const newFlat = {
            id: this.lastID,
            flatNo,
            sqft,
            monthlyMaintenance,
            advancePaid: advancePaid || 0,
            calculatedAmount: calculatedAmount || 0,
            paymentAdjusted: paymentAdjusted || 0,
            toBePaid,
            remainingAmount: remainingAmount || 0,
            status: 'pending'
        };
        res.status(201).json(newFlat);
    });
});

// Update flat (toggle status)
app.put('/api/flats/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
        return res.status(400).json({ error: 'Status is required' });
    }

    const sql = 'UPDATE flats SET status = ? WHERE id = ?';
    db.run(sql, [status, id], function (err) {
        if (err) {
            console.error('Error updating flat:', err.message);
            return res.status(500).json({ error: err.message });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Flat not found' });
        }

        res.json({ message: 'Flat updated successfully', changes: this.changes });
    });
});

// Delete flat
app.delete('/api/flats/:id', (req, res) => {
    const { id } = req.params;
    const sql = 'DELETE FROM flats WHERE id = ?';

    db.run(sql, id, function (err) {
        if (err) {
            console.error('Error deleting flat:', err.message);
            return res.status(500).json({ error: err.message });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Flat not found' });
        }

        res.json({ message: 'Flat deleted successfully', changes: this.changes });
    });
});

// Get specific setting
app.get('/api/settings/:key', (req, res) => {
    const { key } = req.params;
    const sql = 'SELECT value FROM settings WHERE key = ?';
    db.get(sql, [key], (err, row) => {
        if (err) {
            console.error(`Error fetching setting ${key}:`, err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ value: row ? row.value : null });
    });
});

// Save/update any setting
app.post('/api/settings', (req, res) => {
    const { key, value } = req.body;

    if (!key || value === undefined) {
        return res.status(400).json({ error: 'Key and value are required' });
    }

    const sql = `
        INSERT INTO settings (key, value, updated_at) 
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(key) 
        DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP
    `;

    db.run(sql, [key, value, value], function (err) {
        if (err) {
            console.error(`Error saving setting ${key}:`, err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: `Setting ${key} saved successfully` });
    });
});

// Get logo (legacy support)
app.get('/api/logo', (req, res) => {
    const sql = 'SELECT value FROM settings WHERE key = ?';
    db.get(sql, ['logo'], (err, row) => {
        if (err) {
            console.error('Error fetching logo:', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ logo: row ? row.value : null });
    });
});

// Upload/update logo (reusing generic logic)
app.post('/api/logo', (req, res) => {
    const { logo } = req.body;
    if (!logo) return res.status(400).json({ error: 'Logo data is required' });

    const sql = `
        INSERT INTO settings (key, value, updated_at) 
        VALUES ('logo', ?, CURRENT_TIMESTAMP)
        ON CONFLICT(key) 
        DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP
    `;

    db.run(sql, [logo, logo], function (err) {
        if (err) {
            console.error('Error saving logo:', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Logo saved successfully' });
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        database: DB_PATH,
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n=================================`);
    console.log(`✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ Database: ${DB_PATH}`);
    console.log(`=================================\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('\n✓ Database connection closed');
        }
        console.log('✓ Server shut down gracefully');
        process.exit(0);
    });
});
