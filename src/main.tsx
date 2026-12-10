import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Workbox service worker for 100% offline app shell + puzzle pack caching
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
