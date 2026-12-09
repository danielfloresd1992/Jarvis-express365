import { useCallback, useContext, useMemo, useState } from 'react';
import { ReactReduxContext } from 'react-redux';
import { showBoxModal } from '../../../store/slices/boxModal.js';
import { isStaleRecord, recordDay, staleSaveProblem, dayText, daysBetween } from '../../../libs/tickets/staleRecords.js';


/*  LAS ROTACIONES DE DÍAS ANTERIORES, EN MESAS (propuesta «B · Pendientes aparte», elegida por el usuario)
 *
 *  Las rotaciones que se quedaron sin guardar en un día operativo que ya pasó (staleRecords.js) están bloqueadas:
 *  no se modifican, solo se guardan o se eliminan. Este hook dice cuáles son y hace las dos cosas, de una en una o
 *  todas a la vez; lo visible es RegisterStaleBlock.
 *
 *      guardar    como el disquete (store.closeRecord): sube CERRADA por la cola de la subida en vivo y su fila se
 *                 limpia ya, también sin internet. La API la guarda en SU día operativo y la marca como abandonada
 *                 ('abandoned'); cuando contesta, entra en Registros. Si no la acepta, vuelve a Mesas.
 *                 Una a la que le falta la mesa o la hora de Ocupa no se puede guardar: ya no se puede escribir.
 *      traer a hoy  la que no se puede guardar por eso vuelve a nacer hoy y deja de estar bloqueada, para
 *                 completarla (pedido del usuario, 2026-11-20: «no quisiera perderlas»). Antes solo se podía eliminar.
 *      eliminar   su fila de Mesas queda en blanco, sin guardarse. Se pregunta antes: no se puede deshacer.
 *
 *  LAS QUE CLIENT365 YA VERIFICÓ (isVerified) no se eliminan: lo verificado queda (la API también lo niega). Antes la
 *  papelera no hacía nada y no decía por qué; ahora lo dice. Y como su Ocupa tampoco se puede escribir, se GUARDAN
 *  aunque les falte (staleSaveProblem con `verified`; pedido del usuario, 2026-12-01): esa es su salida.
 *
 *  Se pregunta con el BoxModal de la aplicación; en la ventana flotante, que no monta Redux, con window.confirm.
 *
 *  OCULTARLAS (pedido del usuario, 2026-12-09): solo cambia lo que se ve, y solo en este equipo; ni se guardan ni se
 *  eliminan. Lo recuerda useHiddenRows, el mismo que recuerda las mesas de hoy ocultas.
 *
 *      una      clic derecho en su fila › «Ocultar la mesa» (staleRowMenuOf). Sale del bloque, y su cabecera dice
 *               cuántas hay ocultas, con la tecla que las devuelve («Mostrar N ocultas»).
 *      todas    «Ocultar» pliega el bloque en una sola barra, y «Mostrar las N» lo despliega.
 *
 *  «Guardar las N» y «Eliminar las N» son las que SE VEN: una oculta se apartó a propósito, y no se guarda ni se
 *  elimina sin volver a mirarla. Una que se queda sin guardar después (pasa otro día) sale a la vista: el bloque
 *  vuelve a verse solo, para que nadie se entere tarde.
 */


// plural = «una o varias rotaciones»
const plural = (count) => (count === 1 ? 'la rotación' : `las ${count} rotaciones`);

// NO_IDS = «ninguna oculta», sin quien las recuerde
const NO_IDS = new Set();

// asideText = «las ocultas no entran», al final de la pregunta de guardar o eliminar todas. Sin ocultas, nada.
const asideText = (count, verb) => (count === 0 ? ''
    : count === 1 ? `\n\nLa oculta no se ${verb}: sigue aparte, sin guardar.`
        : `\n\nLas ${count} ocultas no se ${verb}n: siguen aparte, sin guardar.`);

// verifiedNotice = «por qué no se eliminaron», dicho al operador
const verifiedNotice = (count) => (count === 1
    ? 'Una está verificada en Client365: no se elimina, guárdala con el disquete'
    : `${count} están verificadas en Client365: no se eliminan, guárdalas con el disquete`);


/*  @param {Array}    records          las rotaciones de Mesas (store.records)
 *  @param {string}   today            el día operativo de hoy, 'AAAA-MM-DD' (useOperationalDay)
 *  @param {string}   establishmentId  el _id del local, para guardarlas
 *  @param {function} closeRecord      guardarla, como el disquete (store.closeRecord): false si no se pudo
 *  @param {function} clearRecord      dejar una fila en blanco (store.clearRecord)
 *  @param {function} bringToToday     traer a hoy una que no se puede guardar (store.bringToToday)
 *  @param {function} isVerified       Client365 ya marcó algo de ella (store.isVerifiedRecord)
 *  @param {object}   hiddenRows       opcional. Las rotaciones que este equipo ocultó (useHiddenRows): { ids, hide, show }.
 *                                     Sin él no se oculta nada: ni el bloque ni una fila.
 */
export default function useStaleRotations({ records, today, establishmentId, closeRecord, clearRecord, bringToToday, isVerified = () => false, hiddenRows = null }) {

    const reduxStore = useContext(ReactReduxContext)?.store ?? null;

    // problemOf = «por qué no se puede guardar en su día», o '': a una verificada no se le pide Ocupa
    const problemOf = useCallback((record) => staleSaveProblem(record, { verified: isVerified(record) }), [isVerified]);

    // stale = «las rotaciones de días anteriores», en el orden de Mesas; ids, para apartarlas de la tabla
    const stale = useMemo(() => records.filter(record => isStaleRecord(record, today)), [records, today]);
    const ids = useMemo(() => new Set(stale.map(record => record.id)), [stale]);

    // days = «de qué días son», del más viejo al más nuevo
    const days = useMemo(() => [...new Set(stale.map(recordDay))].sort(), [stale]);

    // visible = «las que se ven en el bloque»: las que este equipo no ocultó (useHiddenRows); hiddenCount, cuántas sí
    const hiddenIds = hiddenRows?.ids ?? NO_IDS;
    const visible = useMemo(() => stale.filter(record => !hiddenIds.has(record.id)), [stale, hiddenIds]);
    const hiddenCount = stale.length - visible.length;

    // hidden = «el bloque está plegado»: este equipo ocultó TODAS las que hay. Una que no estaba lo vuelve a abrir.
    const hidden = stale.length > 0 && visible.length === 0;

    // hide / show = «plegar el bloque» (ocultar las que quedan a la vista) / «mostrar todas las ocultas». hideOne, una
    // sola, desde el clic derecho en su fila. Solo cambia lo que se ve, en este equipo; las mesas de hoy no se tocan.
    const hide = useCallback(() => hiddenRows?.hide(visible.map(record => record.id)), [hiddenRows, visible]);
    const show = useCallback(() => hiddenRows?.show(stale.map(record => record.id)), [hiddenRows, stale]);
    const hideOne = useCallback((record) => hiddenRows?.hide(record.id), [hiddenRows]);

    // busy = «se está guardando»: con la cola no se espera a la API, así que las teclas nunca se quedan quietas.
    // Se sigue devolviendo para RegisterStaleBlock. notice = «lo que no salió»
    const busy = false;
    const [notice, setNotice] = useState('');


    // ask = «preguntar antes de hacer algo que no se deshace»
    const ask = useCallback((title, message, acceptLabel, onAccept) => {
        if (!reduxStore) {
            if (window.confirm(`${message}\n\n¿Seguir?`)) onAccept();
            return;
        }
        reduxStore.dispatch(showBoxModal({ tone: 'warning', title, message, onAccept, acceptLabel, cancelLabel: 'Cancelar' }));
    }, [reduxStore]);


    // save = «guardar estas rotaciones», como el disquete: se cierran por la cola y sus filas se limpian ya (optimista).
    // Las que no se pueden guardar se cuentan y se dicen. Cómo va la subida lo dice la barra (SyncStatus).
    const save = useCallback((list) => {
        if (!establishmentId) return setNotice('Elige primero el local');

        const savable = list.filter(record => !problemOf(record));
        const skipped = list.length - savable.length;
        const failed = savable.filter(record => !closeRecord(record)).length;

        setNotice([
            failed > 0 ? `${failed === 1 ? 'Una no se pudo guardar' : `${failed} no se pudieron guardar`}: falta el local` : '',
            skipped > 0 ? `${skipped === 1 ? 'Una no se pudo guardar' : `${skipped} no se pudieron guardar`}: les falta la mesa o la hora de Ocupa. Tráelas a hoy para completarlas` : '',
        ].filter(Boolean).join(' · '));
    }, [establishmentId, closeRecord, problemOf]);

    // bringOne = «traer a hoy una rotación que no se puede guardar en su día», para completarla. A una que sí se puede
    // guardar no: se guarda en su día, que es donde pasó.
    const bringOne = useCallback((record) => {
        if (!bringToToday || !problemOf(record)) return;
        setNotice('');
        bringToToday(record.id);
    }, [bringToToday, problemOf]);

    // remove = «quitar estas rotaciones de Mesas, sin guardarlas». Las verificadas se quedan, y se dice por qué
    const remove = useCallback((list) => {
        const kept = list.filter(record => clearRecord(record.id) === false).length;
        setNotice(kept > 0 ? verifiedNotice(kept) : '');
    }, [clearRecord]);


    // saveOne / saveAll = «guardar una / todas las que se ven». Todas, se pregunta: es mucho de una vez.
    const saveOne = useCallback((record) => save([record]), [save]);
    const saveAll = useCallback(() => {
        if (visible.length === 0) return;
        const listDays = [...new Set(visible.map(recordDay))].sort();
        const late = listDays.length === 1 ? ` del ${dayText(listDays[0])}, ${daysBetween(listDays[0], today)} ${daysBetween(listDays[0], today) === 1 ? 'día' : 'días'} tarde` : ' de días anteriores';
        ask(
            'Guardar rotaciones de días anteriores',
            `Se van a guardar ${plural(visible.length)}${late}. Cada una va a Registros de su día, marcada como abandonada: no se guardó a tiempo.\n\nLas que no tengan mesa u hora de Ocupa no se pueden guardar.${asideText(hiddenCount, 'guarda')}`,
            'Guardar',
            () => save(visible),
        );
    }, [visible, hiddenCount, today, ask, save]);

    // deleteOne / deleteAll = «eliminar una / todas las que se ven», preguntando antes
    const deleteOne = useCallback((record) => {
        // Una verificada no se elimina: se dice ya, sin preguntar algo que luego no se va a hacer
        if (isVerified(record)) {
            setNotice(`Mesa ${record.tableNumber || 'sin número'}: verificada en Client365, no se elimina. Guárdala con el disquete`);
            return;
        }
        ask(
            'Eliminar una rotación de otro día',
            `Se elimina de Mesas la rotación de la mesa ${record.tableNumber || 'sin número'} del ${dayText(recordDay(record))}, sin guardarse.\n\nNo se puede deshacer.`,
            'Eliminar',
            () => remove([record]),
        );
    }, [ask, remove, isVerified]);
    const deleteAll = useCallback(() => {
        if (visible.length === 0) return;
        ask(
            'Eliminar rotaciones de días anteriores',
            `Se eliminan de Mesas ${plural(visible.length)} de días anteriores, sin guardarse.\n\nNo se puede deshacer.${asideText(hiddenCount, 'elimina')}`,
            'Eliminar',
            () => remove(visible),
        );
    }, [visible, hiddenCount, ask, remove]);


    // canHide = «se pueden ocultar»: sin quien recuerde las ocultas, ni sus teclas ni la opción del clic derecho salen
    const canHide = Boolean(hiddenRows);

    return useMemo(
        () => ({
            records: stale, visible, hiddenCount, ids, days, today, busy, notice, hidden,
            hide: canHide ? hide : null, show: canHide ? show : null, hideOne: canHide ? hideOne : null,
            saveOne, saveAll, bringOne, deleteOne, deleteAll, problemOf, isVerified,
        }),
        [stale, visible, hiddenCount, ids, days, today, busy, notice, hidden, canHide, hide, show, hideOne, saveOne, saveAll, bringOne, deleteOne, deleteAll, problemOf, isVerified]
    );
}
