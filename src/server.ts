import { app } from "./app.ts";
import { initDb } from "./db/index.ts";


const port = Number(process.env.PORT) || 3000;

await initDb();

app.listen(port, () => {
    console.log(`Listening on http://localhost:${port}`);
});