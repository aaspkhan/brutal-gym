import './styles/base.css';
import './styles/sections.css';
import './styles/tools.css';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';

// fetch the 3D code alongside React, not after it
void import('./three/stage');

const root = document.getElementById('root')!;
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
