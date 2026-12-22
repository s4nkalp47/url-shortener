import express from 'express';
import type {Request, Response, NextFunction} from 'express';
import { shorteningRouter } from './shortening/routes.ts';
import { redirectionRouter } from './redirection/routes.ts';

export const app = express();

app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
    res.json({ok: true});
});

app.use('/api', shorteningRouter);

app.use(redirectionRouter);

app.use((_req: Request, res: Response) => {
    res.status(404).json({error: 'Not found'});
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'Invalid JSON' });
        return;
    }
    console.error(err);
    res.status(500).json({error: 'Internal server error'});
});