import { Router } from "express";
import { resolveLink } from './resolveLink.ts';
import { recordClick } from "../analytics/clickCounter.ts";

const CODE_PATTERN = /^[0-9a-zA-Z]{1,16}$/;

export const redirectionRouter = Router();

redirectionRouter.get('/:code', async (req, res) => {
    const { code } = req.params;
    if(!CODE_PATTERN.test(code)){
        res.status(404).json({ error: 'Not found' });
        return;
    }
    const link = await resolveLink(code);
    if (!link) {
    res.status(404).json({ error: 'Not found' });
        return;
    }
    if (link.expiresAt !== null && link.expiresAt <= Date.now()) {
        res.status(410).json({ error: 'This link has expired' });
        return;
    }
    recordClick(code);
    res.redirect(302, link.longUrl);
})