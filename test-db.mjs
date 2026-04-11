// test-db.mjs
import mysql from 'mysql2/promise';

async function testConnection() {
    console.log('Testing TiDB Cloud Connection...');
    console.log('Host:', process.env.TIDB_HOST);
    console.log('User:', process.env.TIDB_USER);

    try {
        const connection = await mysql.createConnection({
            host: process.env.TIDB_HOST,
            port: Number(process.env.TIDB_PORT),
            user: process.env.TIDB_USER,
            password: process.env.TIDB_PASSWORD,
            database: process.env.TIDB_DATABASE,
            ssl: {
                rejectUnauthorized: false,
            },
        });

        console.log('✅ Successfully connected to TiDB Cloud!');
        
        const [rows] = await connection.execute('SELECT NOW() as currentTime');
        console.log('Query result:', rows);
        
        await connection.end();
        console.log('Connection closed.');
    } catch (error) {
        console.error('❌ Error connecting to TiDB Cloud:', error);
    }
}

testConnection();
