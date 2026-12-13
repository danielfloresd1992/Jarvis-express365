import { useCallback, useEffect, useState } from 'react';


/*  MAXIMIZAR LA TABLA DE MESAS
 *
 *  Sincroniza el estado maximizado entre NavBar (donde vive el botón para maximizar/restaurar)
 *  y RegisterBoard / Registers (que oculta las cabeceras de opciones y expande la tabla al máximo).
 *  Aplica la clase 'table-maximized' en <html>, igual que 'has-app-bar' en NavBar.jsx.
 */

const MAXIMIZED_CLASS = 'table-maximized';
const MAXIMIZED_EVENT = 'jarvis:table-maximized';


// readMaximized = «leer si la tabla está maximizada ahora»
const readMaximized = () => (
    typeof document !== 'undefined' && document.documentElement.classList.contains(MAXIMIZED_CLASS)
);

// setTableMaximized = «activar o desactivar el modo tabla maximizada y avisar a los componentes»
export function setTableMaximized(nextValue) {
    if (typeof document === 'undefined') return;
    const enabled = Boolean(nextValue);
    document.documentElement.classList.toggle(MAXIMIZED_CLASS, enabled);
    window.electronAPI?.setMinSize?.(enabled ? 480 : 900, enabled ? 320 : 600);
    window.dispatchEvent(new CustomEvent(MAXIMIZED_EVENT, { detail: enabled }));
}

export function useTableMaximized() {
    const [maximized, setMaximized] = useState(readMaximized);

    useEffect(() => {
        const handleChange = (event) => setMaximized(Boolean(event.detail));
        window.addEventListener(MAXIMIZED_EVENT, handleChange);
        return () => window.removeEventListener(MAXIMIZED_EVENT, handleChange);
    }, []);

    const toggle = useCallback(() => setTableMaximized(!readMaximized()), []);
    return { maximized, toggle, setMaximized: setTableMaximized };
}
