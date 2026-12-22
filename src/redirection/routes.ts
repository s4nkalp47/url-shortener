import { Router } from "express";
import { findByCode } from "../db/shortUrls.ts";

const CODE_PATTERN = /^[0-9a-zA-Z]{1,16}$/;

export const redirectionRouter = Router();

redirectionRouter.get('/:code', async (req, res) => {
    const { code } = req.params;
    if(!CODE_PATTERN.test(code)){
        res.status(404).json({ error: 'Not found' });
        return;
    }
    const row = await findByCode(code);
    if(!row){
        res.status(404).json({ error: 'Not found'});
        return;
    }
    if(row.expires_at && row.expires_at.getTime() <= Date.now()){
        res.status(410).json({error: 'This link has expired' });
        return;
    }
    res.redirect(302, row.long_url);
})