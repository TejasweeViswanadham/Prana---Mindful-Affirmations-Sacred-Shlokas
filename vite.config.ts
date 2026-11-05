import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import {ttsMiddleware} from './server/tts.ts';
import {securityHeaders} from './server/security.ts';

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

export default defineConfig(({mode}) => {
  // Make GEMINI_API_KEY from .env / .env.local available to the server-side
  // TTS handler only. It is NOT exposed to the browser bundle.
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of ['GEMINI_API_KEY', 'GEMINI_TTS_MODEL', 'GEMINI_TTS_MAX_RPM']) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }

  return {
    plugins: [react(), tailwindcss(), geminiTtsApi()],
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
