const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'AR Backend is running' });
});

// Get AR Customers list
app.get('/api/customers', async (req, res) => {
    try {
        const { search, limit = 100 } = req.query;
        let sql = `SELECT TOP ${parseInt(limit)} * FROM ARCustomer`;
        if (search) {
            sql += ` WHERE CustName LIKE '%${search}%' OR CustID LIKE '%${search}%'`;
        }
        sql += ' ORDER BY CustName';

        const result = await db.query(sql);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single customer by ID
app.get('/api/customers/:id', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT * FROM ARCustomer WHERE CustID = '${req.params.id}'`
        );
        if (result.length === 0) {
            return res.status(404).json({ error: 'Customer not found' });
        }
        res.json(result[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get AR Balance
app.get('/api/balance', async (req, res) => {
    try {
        const { custId } = req.query;
        let sql = 'SELECT TOP 100 * FROM ARBalance';
        if (custId) {
            sql += ` WHERE CustID = '${custId}'`;
        }
        const result = await db.query(sql);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get AR Collections
app.get('/api/collections', async (req, res) => {
    try {
        const { limit = 100 } = req.query;
        const result = await db.query(`SELECT TOP ${parseInt(limit)} * FROM ARCollection ORDER BY CollectionID DESC`);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Sales Reps
app.get('/api/salesreps', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM ARSalesRep ORDER BY SalesRepName');
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get Areas
app.get('/api/areas', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM ARAreaA ORDER BY AreaID');
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============ SALES DASHBOARD ENDPOINTS ============

// Get recent sales transactions
app.get('/api/sales/transactions', async (req, res) => {
    try {
        const { limit = 50, startDate, endDate } = req.query;
        let sql = `
            SELECT TOP ${parseInt(limit)} 
                h.TrNo, h.TrDate, h.CustID, c.CustName, 
                h.SalesRepID, h.NetAmt, h.Tax, h.Taxable,
                h.Posted, h.TrType
            FROM RPTransHdr h
            LEFT JOIN ARCustomer c ON h.CustID = c.CustID
            WHERE h.TransCode = 3
        `;
        if (startDate) sql += ` AND h.TrDate >= '${startDate}'`;
        if (endDate) sql += ` AND h.TrDate <= '${endDate}'`;
        sql += ' ORDER BY h.TrDate DESC, h.TrNo DESC';

        const result = await db.query(sql);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get sales summary statistics
app.get('/api/sales/summary', async (req, res) => {
    try {
        const { year, month } = req.query;

        // Total transactions count
        const countResult = await db.query(`
            SELECT COUNT(*) as total_transactions 
            FROM RPTransHdr WHERE TransCode = 3
        `);

        // Recent sales (last 30 days)
        const recentResult = await db.query(`
            SELECT COUNT(*) as recent_count, COALESCE(SUM(NetAmt), 0) as recent_total
            FROM RPTransHdr 
            WHERE TransCode = 3 AND TrDate >= DATEADD(day, -30, GETDATE())
        `);

        // Today's sales
        const todayResult = await db.query(`
            SELECT COUNT(*) as today_count, COALESCE(SUM(NetAmt), 0) as today_total
            FROM RPTransHdr 
            WHERE TransCode = 3 AND TrDate = CAST(GETDATE() AS DATE)
        `);

        res.json({
            totalTransactions: countResult[0]?.total_transactions || 0,
            recentCount: recentResult[0]?.recent_count || 0,
            recentTotal: recentResult[0]?.recent_total || 0,
            todayCount: todayResult[0]?.today_count || 0,
            todayTotal: todayResult[0]?.today_total || 0
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get top customers by sales
app.get('/api/sales/top-customers', async (req, res) => {
    try {
        const { limit = 10 } = req.query;
        const result = await db.query(`
            SELECT TOP ${parseInt(limit)}
                h.CustID, c.CustName,
                COUNT(*) as transaction_count,
                SUM(h.NetAmt) as total_sales
            FROM RPTransHdr h
            LEFT JOIN ARCustomer c ON h.CustID = c.CustID
            WHERE h.TransCode = 3
            GROUP BY h.CustID, c.CustName
            ORDER BY total_sales DESC
        `);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get monthly sales trend
app.get('/api/sales/monthly', async (req, res) => {
    try {
        const { year } = req.query;
        let sql = `
            SELECT 
                YEAR(TrDate) as year,
                MONTH(TrDate) as month,
                COUNT(*) as transaction_count,
                SUM(NetAmt) as total_sales
            FROM RPTransHdr
            WHERE TransCode = 3
        `;
        if (year) sql += ` AND YEAR(TrDate) = ${parseInt(year)}`;
        sql += ' GROUP BY YEAR(TrDate), MONTH(TrDate) ORDER BY year DESC, month DESC';

        const result = await db.query(sql);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get transaction details
app.get('/api/sales/transactions/:trNo/details', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT d.*, i.ItemName
            FROM RPTransDtl d
            LEFT JOIN INItem i ON d.ItemID = i.ItemID
            WHERE d.Sys IN (SELECT Sys FROM RPTransHdr WHERE TrNo = '${req.params.trNo}')
            ORDER BY d.LineNo
        `);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`AR Backend running on http://localhost:${PORT}`);
});
