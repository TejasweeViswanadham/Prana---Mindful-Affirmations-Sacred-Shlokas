/**
 * Production server: serves the built app from dist/ and the Gemini voice API.
 *   npm run build && npm start
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { ttsMiddleware } from './tts.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: [path.join(root, '.env.local'), path.join(root, '.env')], quiet: true });
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 3000);

const app = express();
app.use(ttsMiddleware());
app.use(express.static(dist));
app.get(/.*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

app.listen(port, () => {
  console.log(`Prana running on http://localhost:${port}`);
});
