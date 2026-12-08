import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ProveedorTema } from './contexto/ContextoTema.jsx'

// ─────────────────────────────────────────────────────────────────────────────
// Control de versión del localStorage.
// Al cambiar STORAGE_VERSION se limpian automáticamente los datos del
// localStorage incompatibles con la versión actual del código.
// ─────────────────────────────────────────────────────────────────────────────
const STORAGE_VERSION = "2";

const versionGuardada = localStorage.getItem("storageVersion");

if (versionGuardada !== STORAGE_VERSION) {
  const temaPrevio = localStorage.getItem("theme");
  localStorage.clear();
  localStorage.setItem("storageVersion", STORAGE_VERSION);
  if (temaPrevio) localStorage.setItem("theme", temaPrevio);
  console.info(`[SIGUNP] localStorage actualizado a versión ${STORAGE_VERSION}.`);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ProveedorTema>
      <App />
    </ProveedorTema>
  </StrictMode>,
)

// Registrar Service Worker con actualización automática (crucial para PWA en iPhone/Safari)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  let recargandoPorUpdate = false;
  const yaTeniaControlador = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (yaTeniaControlador && !recargandoPorUpdate) {
      recargandoPorUpdate = true;
      window.location.reload();
    }
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});

        // Revisar actualizaciones cada vez que el estudiante vuelve a abrir la app en su iPhone
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        });
      })
      .catch((err) => {
        console.warn('[SIGUNP PWA] No se pudo registrar el Service Worker:', err);
      });
  });
}
