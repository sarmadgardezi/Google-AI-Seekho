// src/lib/db.ts
import mysql from 'mysql2/promise';

let connection: mysql.Connection | null = null;

export const getConnection = async () => {
    if (connection) return connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.TIDB_HOST,
            port: Number(process.env.TIDB_PORT),
            user: process.env.TIDB_USER,
            password: process.env.TIDB_PASSWORD,
            database: process.env.TIDB_DATABASE,
            ssl: {
                // If you have a CA cert, provide it here. 
                // For testing, we can try and see if the default SSL configuration works.
                // You can also use { rejectUnauthorized: false } if you want to bypass verification.
                minVersion: 'TLSv1.2',
                rejectUnauthorized: false, // Set to true after path is added
            },
        });
        console.log('Successfully connected to TiDB Cloud!');
        return connection;
    } catch (error) {
        console.error('Error connecting to TiDB Cloud:', error);
        throw error;
    }
};

export const query = async (sql: string, params?: any[]) => {
    const conn = await getConnection();
    const [results] = await conn.execute(sql, params);
    return results;
};
