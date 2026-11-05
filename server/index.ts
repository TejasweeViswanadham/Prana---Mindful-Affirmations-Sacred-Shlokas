/**
 * Production server: serves the built app from dist/ and the Gemini voice API.
 *   npm run build && npm start
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { ttsMiddleware } from './tts.ts';
import { securityHeaders } from './security.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: [path.join(root, '.env.local'), path.join(root, '.env')], quiet: true });
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 3000);

const app = express();
app.disable('x-powered-by');
// Behind a hosting proxy (Cloud Run, nginx…) set TRUST_PROXY=1 so HTTPS and client IPs are seen correctly
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);

app.use(securityHeaders());
app.use(ttsMiddleware());
// Only the built files are served; dotfiles (.env…) are never exposed
app.use(
  express.static(dist, {
    dotfiles: 'deny',
    maxAge: '1h',
    setHeaders: (res, file) => {
      if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
    },
  })
);
app.get(/.*/, (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(dist, 'index.html'));
});

// Listens on all interfaces like most hosts expect; set HOST=127.0.0.1 to keep it private to this machine
const host = process.env.HOST || '0.0.0.0';
app.listen(port, host, () => {
  console.log(`Prana running on http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
});
