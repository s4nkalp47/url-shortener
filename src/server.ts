import { app } from "./app.ts";
import { initDb } from "./db/index.ts";
import { flushClicks } from "./analytics/clickCounter.ts";


const port = Number(process.env.PORT) || 3000;

await initDb();

app.listen(port, () => {
    console.log(`Listening on http://localhost:${port}`);
});

setInterval(() => {
  flushClicks().catch((err) => console.error('Click flush failed:', err));
}, 5000);