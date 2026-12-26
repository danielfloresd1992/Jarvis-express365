import { lazy } from 'react';

/*  IMPORTACIÓN PEREZOSA CON REINTENTOS Y RECUPERACIÓN ANTE FALLO DE MÓDULO
 *
 *  Evita que un micro-corte de red, un reinicio de Vite o un despliegue nuevo (chunks con hash
 *  distinto) lance «Failed to fetch dynamically imported module» y desmonte la aplicación entera:
 *    1. Reintenta automáticamente hasta 3 veces con espera escalonada (300 ms, 800 ms).
 *    2. Si sigue fallando por error de carga de módulo, recarga la página UNA sola vez
 *       (protegido en sessionStorage durante 15 s para impedir bucles infinitos).
 *    3. Si el error persiste, lo propaga para que LimiteDeError lo muestre sin pantalla en blanco.
 */

const RETRY_DELAYS_MS = [300, 800];
const RELOAD_STORAGE_KEY = 'jarvis:lazy-reload-at';
const RELOAD_COOLDOWN_MS = 15000;

export const isDynamicImportError = (error) => {
    const message = String(error?.message ?? error ?? '');
    return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk \d+ failed|ChunkLoadError/i.test(message);
};

const waitMs = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const canReloadOnce = () => {
    try {
        const lastReload = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) || 0);
        return !lastReload || (Date.now() - lastReload) > RELOAD_COOLDOWN_MS;
    }
    catch {
        return false;
    }
};

const markReloaded = () => {
    try {
        sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
    }
    catch {
        // Sin sessionStorage disponible: continuamos igual
    }
};

async function loadWithRetry(loader, exportName) {
    let lastError = null;

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
        try {
            const loadedModule = await loader();
            if (exportName) {
                return { default: loadedModule[exportName] };
            }
            return loadedModule;
        }
        catch (error) {
            lastError = error;
            if (!isDynamicImportError(error)) throw error;
            if (attempt < RETRY_DELAYS_MS.length) {
                await waitMs(RETRY_DELAYS_MS[attempt]);
            }
        }
    }

    if (typeof window !== 'undefined' && isDynamicImportError(lastError) && canReloadOnce()) {
        markReloaded();
        window.location.reload();
        // Devolvemos una promesa pendiente mientras el navegador recarga para no disparar pantalla de error
        return new Promise(() => {});
    }

    throw lastError;
}

/**
 * Sustituto directo de React.lazy (y lazyNamed):
 *   lazyWithRetry(() => import('./Componente.jsx'))
 *   lazyWithRetry(() => import('./Componente.jsx'), 'NombreExportado')
 */
export const lazyWithRetry = (loader, exportName = null) => lazy(() => loadWithRetry(loader, exportName));
