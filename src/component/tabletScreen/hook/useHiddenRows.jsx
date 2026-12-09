import { useCallback, useEffect, useMemo, useRef, useState } from 'react';


/*  LAS MESAS OCULTAS (pedido del usuario, 2026-12-09)
 *
 *  Ocultar una rotación la quita de la vista de Mesas SOLO EN ESTE EQUIPO: no se guarda ni se borra, y se sigue
 *  subiendo en vivo como siempre. Lo usan las dos partes de Mesas:
 *
 *      las de hoy           clic derecho en la mesa › «Ocultar la mesa» (rowMenu.js). «Mostrar N ocultas», en la
 *                           barra de herramientas (RegisterToolbar), las devuelve todas de un clic.
 *      las de otros días    «Ocultar» pliega el bloque entero y «Mostrar las N» lo despliega (useStaleRotations).
 *
 *  Se recuerda en localStorage, por local ('mesas-ocultas:<_id>'): sigue igual al recargar, y si se cambia en Home o
 *  en la ventana flotante, la otra se entera (el evento 'storage'). Se guardan los ids de las rotaciones: la que se
 *  guarda o se limpia deja su fila con un id nuevo, así que la próxima mesa que la ocupe se ve. Los ids que ya no
 *  están en Mesas se olvidan la próxima vez que se oculta o se muestra algo.
 */


// hiddenKey = «la llave donde este equipo recuerda las rotaciones que ocultó», una por local
const hiddenKey = (establishmentId) => `mesas-ocultas:${establishmentId}`;

// readHidden = «los ids que este equipo ocultó en ese local». Sin local, sin nada guardado o con algo roto, ninguno.
function readHidden(establishmentId) {
    if (!establishmentId) return [];
    try {
        const saved = JSON.parse(localStorage.getItem(hiddenKey(establishmentId)) ?? '[]');
        return Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : [];
    }
    catch { return []; }
}

// writeHidden = «recordar en este equipo qué rotaciones están ocultas». Si no queda ninguna, se borra la llave.
function writeHidden(establishmentId, ids) {
    if (!establishmentId) return;
    try {
        if (ids.length === 0) localStorage.removeItem(hiddenKey(establishmentId));
        else localStorage.setItem(hiddenKey(establishmentId), JSON.stringify(ids));
    }
    catch { /* en modo privado puede fallar: se quedan así hasta recargar */ }
}

// sameIds = «los dos Set tienen los mismos ids»
const sameIds = (first, second) => first.size === second.size && [...first].every(id => second.has(id));


/*  @param {string} establishmentId  el _id del local: cada local tiene las suyas
 *  @param {Array}  records          las rotaciones de Mesas (store.records), también las de días anteriores
 *  @returns {object}  { ids, hide, show }
 *           ids         Set con las ocultas que siguen en Mesas. El MISMO mientras no cambien: la tabla va con 'memo'.
 *           hide(ids)   ocultar una o varias: un id o una lista
 *           show(ids)   volver a mostrarlas
 */
export default function useHiddenRows({ establishmentId, records }) {

    // saved = «lo que este equipo tiene oculto», con el local al que pertenece: al cambiar de local se lee el suyo
    const [saved, setSaved] = useState(() => ({ local: establishmentId, ids: readHidden(establishmentId) }));
    const savedIds = useMemo(() => (saved.local === establishmentId ? saved.ids : readHidden(establishmentId)), [saved, establishmentId]);

    //  Si lo cambia la otra ventana (Home o la flotante), aquí también
    useEffect(() => {
        if (!establishmentId) return undefined;
        const onStorage = (event) => {
            if (event.key === null || event.key === hiddenKey(establishmentId)) setSaved({ local: establishmentId, ids: readHidden(establishmentId) });
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [establishmentId]);

    // present = «las rotaciones en uso que hay en Mesas»: una fila libre no se oculta
    const present = useMemo(() => new Set(records.filter(record => record.date).map(record => record.id)), [records]);

    // ids = «las ocultas que siguen en Mesas». El mismo Set mientras tenga lo mismo: cada lectura de la IA cambia
    // 'records', y un Set nuevo repintaría la tabla y el bloque de días anteriores sin motivo.
    const next = useMemo(() => new Set(savedIds.filter(id => present.has(id))), [savedIds, present]);
    const idsRef = useRef(next);
    if (!sameIds(idsRef.current, next)) idsRef.current = next;
    const ids = idsRef.current;

    // latestRef = «lo último que se sabe»: así hide y show son siempre las mismas funciones. Van a cada fila, y una
    // función nueva las repintaría todas.
    const latestRef = useRef(null);
    latestRef.current = { establishmentId, savedIds, present };

    // change = «la nueva lista de ocultas», guardada solo con las que siguen en Mesas
    const change = useCallback((makeList) => {
        const { establishmentId: local, savedIds: current, present: inMesas } = latestRef.current;
        const list = [...new Set(makeList(current))].filter(id => inMesas.has(id));
        writeHidden(local, list);
        setSaved({ local, ids: list });
    }, []);

    const hide = useCallback((which) => change(current => [...current, ...[].concat(which)]), [change]);
    const show = useCallback((which) => {
        const out = new Set([].concat(which));
        change(current => current.filter(id => !out.has(id)));
    }, [change]);

    return useMemo(() => ({ ids, hide, show }), [ids, hide, show]);
}
