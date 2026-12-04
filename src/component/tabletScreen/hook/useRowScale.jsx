import { useEffect, useState } from 'react';


/*  LA ALTURA DE LAS FILAS DE MESAS
 *
 *  Pedido del usuario (2026-12-04): «un zoom negativo para empequeñecer las celdas a voluntad en altura», con un
 *  deslizador en el hueco de la barra de herramientas (RowScaleSlider). Es un porcentaje del alto de siempre: 100 =
 *  28 px por fila, como hasta ahora; por debajo, las filas encogen. Solo encoge: 100 ya era el tamaño cómodo.
 *
 *  Los límites viven AQUÍ y en ningún sitio más, como los del zoom del espejo (useZoom): el deslizador los recibe.
 *  Por debajo del 60 % el reloj, la ✕ y los botones de gerente quedarían demasiado pequeños para acertarles.
 *
 *  El valor llega a la tabla (RegisterTable) como la variable CSS --fila-escala, y las alturas de la fila la leen
 *  en registers.css y cells.css. Se recuerda en este equipo.
 */


// ROW_SCALE_KEY = «la llave donde se recuerda la altura de las filas»
const ROW_SCALE_KEY = 'mesas:altura-de-fila';

// ROW_SCALE_MIN = «lo más que encogen las filas», en porcentaje
const ROW_SCALE_MIN = 60;

// ROW_SCALE_MAX = «el alto de siempre», en porcentaje
const ROW_SCALE_MAX = 100;

// ROW_SCALE_STEP = «cuánto cambia en cada paso del deslizador»
const ROW_SCALE_STEP = 5;


// clampScale = «un porcentaje válido»: dentro de los límites y en un paso del deslizador
const clampScale = (value) => {
    const stepped = Math.round(Number(value) / ROW_SCALE_STEP) * ROW_SCALE_STEP;
    return Math.min(ROW_SCALE_MAX, Math.max(ROW_SCALE_MIN, Number.isFinite(stepped) ? stepped : ROW_SCALE_MAX));
};


// readSavedScale = «la altura que usó este equipo la última vez». Sin nada guardado, o con un valor roto o fuera de
// los límites, el alto de siempre.
function readSavedScale() {
    try {
        const saved = Number(localStorage.getItem(ROW_SCALE_KEY));
        if (Number.isFinite(saved) && saved >= ROW_SCALE_MIN && saved <= ROW_SCALE_MAX) return clampScale(saved);
    }
    catch { /* sin acceso al almacenamiento: el alto de siempre */ }
    return ROW_SCALE_MAX;
}


// useRowScale = «la altura de las filas de Mesas»
// Devuelve: { value, min, max, step, change, reset }. 'change' recibe el valor del deslizador; 'reset' vuelve al 100 %.
export default function useRowScale() {

    const [value, setValue] = useState(readSavedScale);

    //  Se guarda en cuanto cambia, para que la próxima vez arranque igual
    useEffect(() => {
        try { localStorage.setItem(ROW_SCALE_KEY, String(value)); }
        catch { /* en modo privado puede fallar: no es motivo para romper nada */ }
    }, [value]);

    return {
        value,
        min: ROW_SCALE_MIN,
        max: ROW_SCALE_MAX,
        step: ROW_SCALE_STEP,
        change: (next) => setValue(clampScale(next)),
        reset: () => setValue(ROW_SCALE_MAX),
    };
}
