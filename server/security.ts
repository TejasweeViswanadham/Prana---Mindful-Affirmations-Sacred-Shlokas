/**
 * Security headers for every response from the production and preview servers.
 *
 * The Content-Security-Policy only allows code, styles, fonts and data from this
 * server itself. The one exception is the YouTube player (privacy-enhanced
 * youtube-nocookie.com), which loads only when the user presses play. So even if
 * something malicious got into the page, it could not load outside scripts or send
 * data anywhere else.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // React sets inline style attributes (colours, sizes), which CSP counts as inline styles
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  // data: = the smallest bundled font files, which the build inlines
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  'frame-src https://www.youtube-nocookie.com',
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** Device features the app never needs; nothing embedded can ask for them either. */
const PERMISSIONS = [
  'camera=()',
  'microphone=()',
  'geolocation=()',
  'payment=()',
  'usb=()',
  'serial=()',
  'bluetooth=()',
  'hid=()',
  'browsing-topics=()',
].join(', ');

function isHttps(req: IncomingMessage): boolean {
  if ((req.socket as { encrypted?: boolean }).encrypted) return true;
  return process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-proto'] === 'https';
}

export function securityHeaders() {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', PERMISSIONS);
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (isHttps(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.removeHeader('X-Powered-By');
    next();
  };
}

/**
 * The same protections as a Cloudflare Pages / Netlify `_headers` file, for when the
 * built app is served as static files without this server. Written to dist/ at build.
 */
export function staticHostHeadersFile(): string {
  const rule = (pattern: string, headers: Record<string, string>) =>
    [pattern, ...Object.entries(headers).map(([k, v]) => `  ${k}: ${v}`)].join('\n');
  return [
    '# Generated from server/security.ts at build time; edit that file, not this one.',
    rule('/*', {
      'Content-Security-Policy': CSP,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': PERMISSIONS,
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    }),
    // The page, the offline worker and the manifest must always be checked for updates
    rule('/sw.js', { 'Cache-Control': 'no-cache' }),
    rule('/manifest.json', { 'Cache-Control': 'no-cache' }),
    rule('/', { 'Cache-Control': 'no-cache' }),
    rule('/index.html', { 'Cache-Control': 'no-cache' }),
    // Built files have a content hash in their name, so they can be kept for a long time
    rule('/assets/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }),
    '',
  ].join('\n');
}
