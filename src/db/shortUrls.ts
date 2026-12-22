import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from './index.ts';
import type { ShortUrlRow } from "./index.ts";
import { encode } from "../utils/base62.ts";

type ShortUrlRecord = ShortUrlRow & RowDataPacket;

export async function findByCode(code:string):
Promise<ShortUrlRow | undefined> {
    const [rows] = await pool.execute<ShortUrlRecord[]>(
        'SELECT * FROM short_urls WHERE code = ?',
        [code],
    );
    return rows[0];
}

export async function createShortUrl(longUrl: string): Promise<ShortUrlRow> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.execute<ResultSetHeader>(
      'INSERT INTO short_urls (long_url) VALUES (?)',
      [longUrl],
    );
    const id = result.insertId;
    const code = encode(id);

    await conn.execute('UPDATE short_urls SET code = ? WHERE id = ?', [code, id]);

    const [rows] = await conn.execute<ShortUrlRecord[]>(
      'SELECT * FROM short_urls WHERE id = ?',
      [id],
    );
    const row = rows[0];
    if (!row) throw new Error(`Row ${id} missing after insert`);

    await conn.commit();
    return row;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}