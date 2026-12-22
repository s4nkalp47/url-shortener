import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 10,
    timezone: 'Z',
    allowPublicKeyRetrieval: true,
});

export async function initDb(): Promise<void> {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS short_urls (
        id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        code        VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE,
        long_url    VARCHAR(2048) NOT NULL,
        user_id     VARCHAR(64) NULL,
        created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        expires_at  DATETIME NULL,
        used_count  BIGINT UNSIGNED NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `
    );
}

export type ShortUrlRow = {
    id: number;
    code: string | null;
    long_url: string;
    user_id: string | null;
    created_at: Date;
    expires_at: Date | null;
    used_count: number;
}