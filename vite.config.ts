import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import {ttsMiddleware} from './server/tts.ts';
import {securityHeaders, staticHostHeadersFile} from './server/security.ts';

/** Serves the Gemini voice API (/api/tts) from the dev and preview servers. */
function geminiTtsApi(): Plugin {
  return {
    name: 'prana-gemini-tts',
    configureServer(server) {
      server.middlewares.use(ttsMiddleware());
    },
    configurePreviewServer(server) {
      // Preview behaves like production, including the strict security headers.
      // (Not used in dev: hot reload needs inline scripts that the policy blocks.)
      server.middlewares.use(securityHeaders());
      server.middlewares.use(ttsMiddleware());
    },
  };
}

/**
 * Writes dist/sw.js (the offline service worker) from pwa/sw.template.js, filling
 * in every file the installed app needs to open without internet. Large photos
 * are left out on purpose: they are saved the first time they are shown.
 */
function pranaServiceWorker(): Plugin {
  const root = import.meta.dirname;
  const publicFiles = (dir: string, base = ''): string[] =>
    readdirSync(dir).flatMap(name => {
      const full = path.join(dir, name);
      const rel = base ? `${base}/${name}` : name;
      return statSync(full).isDirectory() ? publicFiles(full, rel) : [rel];
    });
  return {
    name: 'prana-service-worker',
    apply: 'build',
    enforce: 'post', // run after Vite has added index.html to the bundle
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle).filter(f => /\.(js|css|woff2|html)$/.test(f) && f !== 'sw.js');
      const statics = publicFiles(path.join(root, 'public')).filter(f => !f.startsWith('images/'));
      // The page itself is always needed to open offline. It is saved as `/` (not
      // `/index.html`) because static hosts such as Cloudflare Pages redirect /index.html to /.
      const urls = ['/', ...[...new Set([...built, ...statics])].filter(f => f !== 'index.html').sort().map(f => `/${f}`)];
      const template = readFileSync(path.join(root, 'pwa', 'sw.template.js'), 'utf8');
      // Hash file contents, not just names: public files (manifest, icons) keep their names
      // when edited, and a byte-identical sw.js would never update on installed phones.
      const hash = createHash('sha256').update(urls.join('|')).update(template);
      for (const name of Object.keys(bundle).sort()) {
        const out = bundle[name];
        if (name !== 'sw.js') hash.update(name).update(out.type === 'chunk' ? out.code : out.source);
      }
      for (const f of statics) hash.update(f).update(readFileSync(path.join(root, 'public', f)));
      const version = hash.digest('hex').slice(0, 12);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template.replace('__VERSION__', version).replace('__PRECACHE_URLS__', JSON.stringify(urls, null, 2)),
      });
    },
  };
}

/**
 * Writes dist/_headers so static hosts (Cloudflare Pages, Netlify) send the same
 * security and caching headers as server/index.ts.
 */
function staticHostHeaders(): Plugin {
  return {
    name: 'prana-static-host-headers',
    apply: 'build',
    generateBundle() {
      this.emitFile({type: 'asset', fileName: '_headers', source: staticHostHeadersFile()});
    },
  };
}

export default defineConfig(({mode}) => {
  // Make GEMINI_API_KEY from .env / .env.local available to the server-side
  // TTS handler only. It is NOT exposed to the browser bundle.
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of [
    'GEMINI_API_KEY',
    'GEMINI_TTS_MODEL',
    'GEMINI_TTS_MAX_RPM',
    'GEMINI_TTS_MAX_PER_DAY',
    'GEMINI_TTS_MAX_RPM_PER_CLIENT',
  ]) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }

  return {
    plugins: [react(), tailwindcss(), geminiTtsApi(), pranaServiceWorker(), staticHostHeaders()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
