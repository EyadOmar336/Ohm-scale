import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {SettingsProvider} from './lib/i18n.tsx';
import './index.css';

async function initServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  const swUrl = import.meta.env.DEV ? '/dev-sw.js?dev-sw' : '/sw.js';

  try {
    // Check that the SW script is not behind an auth/preview proxy redirect
    // (Chromium rejects ServiceWorker registration if the script URL redirects).
    const probe = await fetch(swUrl, {
      method: 'GET',
      redirect: 'manual',
      credentials: 'same-origin',
    });

    if (
      probe.type === 'opaqueredirect' ||
      probe.redirected ||
      (probe.status >= 300 && probe.status < 400) ||
      !probe.ok
    ) {
      return;
    }
  } catch {
    return;
  }

  registerSW({
    immediate: true,
    onRegisterError() {
      // Ignore registration blocks in restricted iframe/preview contexts
    },
  });
}

void initServiceWorker();

createRoot(document.getElementById('root')!).render(
  <SettingsProvider>
    <App />
  </SettingsProvider>,
);
