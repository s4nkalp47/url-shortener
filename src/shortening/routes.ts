import { Router } from 'express';
import { createShortUrl } from '../db/shortUrls.ts';
import { normalizeUrl } from './normalizeUrl.ts';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

export const shorteningRouter = Router();

shorteningRouter.post('/shorten', async (req, res) => {
  const longUrl = normalizeUrl(req.body?.url);
  if (!longUrl) {
    res.status(400).json({ error: 'A valid http or https URL is required' });
    return;
  }

  const row = await createShortUrl(longUrl);
  res.status(201).json({
    code: row.code,
    shortUrl: `${BASE_URL}/${row.code}`,
    longUrl: row.long_url,
  });
});