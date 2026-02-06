const odbc = require('odbc');

const connectionString = 'Driver={SQL Anywhere 17};ENG=sjsmod;UID=dba;PWD=sql';

let pool = null;

async function getPool() {
    if (!pool) {
        pool = await odbc.pool(connectionString);
    }
    return pool;
}

async function query(sql, params = []) {
    const connection = await getPool();
    try {
        const result = await connection.query(sql, params);
        return result;
    } catch (error) {
        console.error('Database query error:', error.message);
        throw error;
    }
}

module.exports = { getPool, query };
