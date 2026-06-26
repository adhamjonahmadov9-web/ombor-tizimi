import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress and gracefully catch cross-origin or sandbox browser errors (such as AudioContext/mediaDevices inside iframes)
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    // Avoid console spam, but prevent default browser handling of unhandled script error warnings
    console.warn('Sandbox iframe error intercepted gracefully:', event.message || event);
    event.preventDefault();
  }, true);

  window.addEventListener('unhandledrejection', (event) => {
    console.warn('Sandbox iframe unhandled rejection intercepted gracefully:', event.reason);
    event.preventDefault();
  }, true);
}

// Register Progressive Web App Service Worker if not in an iframe
const isInIframe = () => {
  try {
    return window.self !== window.top;
  } catch (e) {
    return true;
  }
};

try {
  if ('serviceWorker' in navigator) {
    const isDev = import.meta.env.DEV;
    if (isInIframe() || isDev) {
      // Actively unregister any previously registered service workers to prevent iframe interception and development caching errors
      try {
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          for (const registration of registrations) {
            registration.unregister().catch(() => {});
          }
        }).catch(() => {});
      } catch (e) {
        // Ignored
      }
    } else {
      window.addEventListener('load', () => {
        try {
          navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
              console.log('Ombor PWA Service Worker successfully registered on scope:', registration.scope);
            })
            .catch((error) => {
              console.warn('Ombor PWA Service Worker registration failed:', error);
            });
        } catch (e) {
          console.warn('Failed to register service worker inside registration block:', e);
        }
      });
    }
  }
} catch (e) {
  console.warn('Service worker check/unregistration blocked by browser safety:', e);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
