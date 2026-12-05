/*  LO QUE SE PUEDE CAMBIAR DE UNA ROTACIÓN, EN MESAS Y EN REGISTROS
 *
 *  CUALQUIERA cambia y guarda cualquier rotación, sea quien sea y desde el equipo que sea. Pedido del usuario
 *  (2026-11-29, por la tarde): «quita todo el bloqueo para editar o guardar». Ese mismo día hubo unas horas un candado
 *  de autor (y luego de autor o su mismo equipo), y a los operadores se les deshacían las horas y los toques al subirlos.
 *
 *  Lo único que queda fijo es lo que la ÚLTIMA verificación de Client365 CONFIRMÓ, es decir, lo que dijo que está en el
 *  video (la 2 si dijo algo; si no, la 1): su número de mesa y su Ocupa (VERIFIED_FIELDS) y cada toque confirmado. Lo
 *  que la última verificación dijo que NO está —no coincide con el video— se puede corregir (pedido del usuario,
 *  2026-12-05; hasta entonces, cualquier marca lo dejaba fijo). Lo demás —1ra atención, Desocupa, Limpieza, tickets y
 *  toques nuevos— sigue abierto siempre: una mesa en vivo se verifica mientras sigue ocupada.
 *
 *  Quitarla de Mesas es otra cosa: en cuanto la verificación dijo algo de ella, confirmada o no, ya no se quita
 *  (isProtected), porque la verificación la cuenta.
 *
 *  La API dice lo mismo (editProblem y holdVerified, en api_jarvis365 rotation.lib.js) y es la que manda: esto es para
 *  que la pantalla no deje intentarlo y para que un cambio que no vale no se quede a medias en Mesas. Todo es puro.
 *
 *      lock = { verified, marked, touches, note }
 *          verified  la última verificación confirmó la rotación: su mesa y su Ocupa quedan fijas
 *          marked    la verificación ya dijo algo de ella o de alguno de sus toques, confirmado o no: no se quita
 *          touches   Set con el id de cada toque que la última verificación confirmó
 *          note      por qué no se puede cambiar lo que está fijo, dicho al operador
 */


// VERIFIED_FIELDS = «lo de la rotación misma que la verificación deja fijo» (el mismo de la API)
export const VERIFIED_FIELDS = ['tableNumber', 'hourOccupies'];

// VERIFIED_NOTE = «por qué no se cambia lo verificado» (la API responde lo mismo: VERIFIED_LOCK_MESSAGE)
export const VERIFIED_NOTE = 'Verificada en Client365: la mesa, Ocupa y los toques que están en el video ya no se cambian';

// UNCONFIRMED_NOTE = «por qué esta se puede corregir aunque la verificación ya la miró»
export const UNCONFIRMED_NOTE = 'La última verificación dice que no está en el video: la mesa y Ocupa se pueden corregir';

// FREE = «nada fijo»: nadie la ha verificado
export const FREE = Object.freeze({ verified: false, marked: false, touches: new Set(), note: '' });


// isConfirmed = «esta marca de la verificación dice que está en el video» ('confirmed'). Es lo único que deja algo fijo.
// Recibe la marca que vale (finalMark, en verificationMarks.js: la de la verificación 2 si dijo algo; si no, la de la 1).
export const isConfirmed = (mark) => mark?.status === 'confirmed';


// lockOf = «lo que la verificación dejó fijo en una rotación» (ver arriba)
// Recibe { entry }: lo que dijo Client365 de ella (el índice de marcas: { mark, touches: Map id del toque → { mark } },
// donde cada 'mark' es ya la de la última verificación). Sin ninguna marca, FREE.
export function lockOf({ entry = null } = {}) {
    const touchMarks = [...(entry?.touches ?? [])];
    const marked = Boolean(entry?.mark) || touchMarks.some(([, touch]) => touch?.mark);
    if (!marked) return FREE;

    const verified = isConfirmed(entry?.mark);
    const touches = new Set(touchMarks.filter(([, touch]) => isConfirmed(touch?.mark)).map(([id]) => String(id)));
    return { verified, marked, touches, note: VERIFIED_NOTE };
}

// canChange = «se puede cambiar este dato de la rotación»: todo, menos la mesa y Ocupa de una confirmada
export const canChange = (lock, field) => !(lock.verified && VERIFIED_FIELDS.includes(field));

// canChangeTouch = «se puede corregir o quitar este toque»: si la última verificación no lo confirmó
export const canChangeTouch = (lock, touchId) => !lock.touches.has(String(touchId));

// fixedFor = «por qué no se puede cambiar este dato» ('' si se puede)
export const fixedFor = (lock, field) => (canChange(lock, field) ? '' : VERIFIED_NOTE);

// isProtected = «la rotación no se puede quitar de Mesas» (limpiar la fila, o vaciar Mesas): Client365 ya marcó algo de
// ella, confirmado o no. Guardarla con el disquete sí.
export const isProtected = (lock) => Boolean(lock.marked);


// keepRecord = «un cambio hecho aquí en una rotación, sin lo que no se puede cambiar» (keepLocked)
// Verificada: su mesa y su Ocupa como estaban. Cada toque marcado, como estaba, también si se quitó (vuelve al final).
// Devuelve 'after' si no hubo que dejar nada como estaba.
function keepRecord(before, after, lock) {
    let kept = after;

    if (lock.verified) {
        for (const field of VERIFIED_FIELDS) {
            if (kept[field] !== before[field]) kept = { ...kept, [field]: before[field] };
        }
    }

    if (lock.touches.size > 0) {
        const fixed = (before.touch ?? []).filter(touch => lock.touches.has(String(touch.id)));
        const byId = new Map(fixed.map(touch => [touch.id, touch]));
        const present = new Set();
        let touchChanged = false;

        let touches = (after.touch ?? []).map((touch) => {
            const stored = byId.get(touch.id);
            if (!stored) return touch;
            present.add(touch.id);
            if (stored === touch) return touch;
            touchChanged = true;
            return stored;
        });
        const missing = fixed.filter(touch => !present.has(touch.id));
        if (missing.length > 0) {
            touches = [...touches, ...missing];
            touchChanged = true;
        }
        if (touchChanged) kept = { ...kept, touch: touches };
    }

    return kept;
}

// keepLocked = «un cambio hecho aquí en Mesas, sin lo que la verificación dejó fijo» (pedido del usuario, 2026-11-29)
// Recibe las rotaciones antes y después del cambio y lockFor(rotación) → su candado (lockOf), o null si es libre. Mira
// solo las que estaban antes (por su id): las nuevas son de quien las crea. Quitar una rotación entera no se mira aquí
// (isProtected, en quien la quita). Devuelve 'after' tal cual si no hubo que dejar nada como estaba; si no, una lista
// nueva con esas rotaciones como estaban.
export function keepLocked(before, after, lockFor) {
    const previous = new Map(before.map(record => [record.id, record]));
    let changed = false;

    const next = after.map((record) => {
        const old = previous.get(record.id);
        if (!old || old === record) return record;
        const lock = lockFor(old);
        if (!lock || lock === FREE) return record;
        const kept = keepRecord(old, record, lock);
        if (kept !== record) changed = true;
        return kept;
    });

    return changed ? next : after;
}
