import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initPwa } from './pwa/pwa';
import './fonts';
import './index.css';

// Offline install support (service worker, install prompt, update notice)
initPwa();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
