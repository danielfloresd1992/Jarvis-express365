import { useCallback, useEffect, useMemo, useState } from 'react';
import { managerButtons } from './managers.js';
import RegisterBar from './RegisterBar.jsx';
import RegisterViewTabs from './RegisterViewTabs.jsx';
import ShiftLamp from './ShiftLamp.jsx';
import ClearButton from './ClearButton.jsx';
import RegisterTotals from './RegisterTotals.jsx';
import SyncStatus from './SyncStatus.jsx';
import RegisterEstablishment from './RegisterEstablishment.jsx';
import RegisterTable from './RegisterTable.jsx';
import RegisterSaved from './RegisterSaved.jsx';
import RegisterFloorPlan from './RegisterFloorPlan.jsx';
import RegisterTabPanel from './RegisterTabPanel.jsx';
import RegisterToolbar from './RegisterToolbar.jsx';
import RegisterViewSummary from './RegisterViewSummary.jsx';
import useOperationalDay from '../../hook/useOperationalDay.jsx';
import { localOperationalDay } from '../../../../libs/date_time/operationalDay.js';
import { blankRowsFor } from '../../../../libs/tickets/tableRecords.js';
import useStaleRotations from '../../hook/useStaleRotations.jsx';
import useHiddenRows from '../../hook/useHiddenRows.jsx';
import useTableView from '../../hook/useTableView.jsx';
import useRowScale from '../../hook/useRowScale.jsx';
import { useSessionUserId } from '../../hook/useSavedRotations.jsx';


/*  EL REGISTRO, CON SU BARRA
 *
 *  Arriba la barra —las pestañas, el turno, los totales del día y limpiar— y debajo el register: una sola
 *  tabla con las rotaciones de las mesas y, desplegados dentro de cada una, sus procesos.
 *
 *  Es la MISMA pieza en los dos sitios donde se ve el registro: abajo en la ventana flotante
 *  (register.controller.jsx) y en el centro de Home (component/RegisterBoard). Por eso se escribe una
 *  sola vez, y lo de alrededor lo pone cada uno.
 *
 *  Recibe la sesión entera en vez de quince props sueltas: todo lo de aquí sale de ella. Como las
 *  demás piezas de assets/, solo pinta y avisa; quien borra, guarda o reporta es la sesión.
 *
 *  LAS DOS PESTAÑAS ESTÁN SIEMPRE MONTADAS: Mesas (RegisterTable) y Registros (RegisterSaved). Cambiar
 *  de pestaña solo enseña una y oculta la otra (RegisterTabPanel), así que la oculta conserva lo suyo
 *  (pedido del usuario): en Mesas, los procesos y toques desplegados, el aviso de una fila y un guardado
 *  que la API aún no contestó; en Registros, la lista desplegada de una fila (RegisterSavedRow no la
 *  cierra al cambiar de pestaña); en las dos, hasta dónde se había bajado. La tercera, Croquis
 *  (RegisterFloorPlan), es el plano del local solo para mirarlo: pide el croquis la primera vez que se abre.
 *  Los datos viven en la sesión: las mesas en session.store y las rotaciones guardadas en
 *  session.savedRotations. Ahí vive también la pregunta por los tickets que la IA lee otra vez después de
 *  guardarlos (useSavedRotations), que por eso sigue funcionando aunque este componente no esté en pantalla.
 *
 *  Va dentro de una columna flexible (flex-col): la tabla se queda con el alto que sobra.
 */


/*  @param {object} session        la sesión de la tablet: lo que devuelve hook/useTabletSession.jsx
 *  @param {object} establishment  opcional. El local con sus gerentes: en Home, el de Redux
 *                                 (state.establishment). La flotante no monta Redux y usa el de la sesión.
 */
export default function Registers({ session, establishment = session.establishment }) {

    const { reading, tracking, store, savedRotations, linkedNovelties, verificationMarks, justVerified, attention, cleaning, attentionOrigin, cleaningOrigin, clearRegister, reportDelay, shift, shiftChange, shiftOf, dishTypes } = session;
    const { saved, loadSaved, editNotice, editSaved, addSavedTouch, deleteSavedTouch, deleteSaved, addSavedProcess, isOwnSaved, addRecovered } = savedRotations;

    // managers = «los botones de los gerentes del local» (managers.js). Se arman una vez por local: un
    // array nuevo en cada pintado repintaría la tabla entera.
    const managers = useMemo(() => managerButtons(establishment), [establishment]);

    // view = «qué enseña el register»: 'mesas' (la tabla) o 'registros' (las rotaciones guardadas)
    const [view, setView] = useState('mesas');

    //  Al abrir «Registros» se vuelven a pedir las guardadas: así salen también las que otro equipo
    //  guardó mientras se miraba Mesas, aunque su aviso por el socket no haya llegado.
    useEffect(() => {
        if (view === 'registros') loadSaved();
    }, [view, loadSaved]);

    // rowsInUse = «las filas de Mesas en uso»: lo que se perdería al limpiar (ClearButton). Las libres no cuentan.
    const rowsInUse = useMemo(() => store.records.filter(record => record.date).length, [store.records]);

    // addRecoveredHere = «guardar una rotación anotada a mano en Registros», en este local (su _id, como el disquete de Mesas)
    const establishmentId = establishment?._id;

    // hiddenRows = «las rotaciones que este equipo ocultó» (useHiddenRows; pedido del usuario, 2026-12-09): las de hoy, una
    // a una con el clic derecho en la mesa; las de días anteriores, todas juntas desde su bloque. Solo cambia lo que se ve.
    const hiddenRows = useHiddenRows({ establishmentId, records: store.records });

    // stale = «las rotaciones de Mesas de días operativos anteriores»: bloqueadas, arriba y aparte, solo para guardarlas
    // o eliminarlas (useStaleRotations; la tabla las pinta en RegisterStaleBlock). 'today' cambia solo a las 08:00.
    const today = useOperationalDay(localOperationalDay);
    const stale = useStaleRotations({ records: store.records, today, establishmentId, closeRecord: store.closeRecord, clearRecord: store.clearRecord, bringToToday: store.bringToToday, isVerified: store.isVerifiedRecord, hiddenRows });
    const addRecoveredHere = useCallback((fields) => addRecovered(fields, establishmentId), [addRecovered, establishmentId]);

    // userId = «quién usa la app ahora»: con él «Solo mías» oculta en Mesas las rotaciones en vivo de otros usuarios
    const userId = useSessionUserId();

    // tableView = «qué filas de Mesas se ven y en qué orden»: lo buscado, lo que se muestra y el orden de la barra de
    // herramientas (useTableView; pedido del usuario, propuesta «A · Barra de herramientas»). Las de días anteriores
    // no entran: van aparte, arriba. Las ocultas tampoco, salvo al buscarlas.
    const tableView = useTableView({ records: store.records, staleIds: stale?.ids, hiddenIds: hiddenRows.ids, people: store.sync.people, userId, attentionLimit: attention, cleaningLimit: cleaning, dishTypes });

    // showHidden = «volver a ver las mesas de hoy que se ocultaron», todas de un clic (la tecla de la barra de herramientas).
    // Las de días anteriores no: esas se muestran desde su bloque.
    const hiddenToday = tableView.hidden.ids;
    const showHidden = useCallback(() => hiddenRows.show(hiddenToday), [hiddenRows, hiddenToday]);

    // rowScale = «la altura de las filas de Mesas», en porcentaje: el deslizador de la barra de herramientas (useRowScale;
    // pedido del usuario). A la tabla solo le llega el número, para no repintarla con un objeto nuevo en cada pintado.
    const rowScale = useRowScale();

    //  Con filas más bajas caben más: tantas filas libres como hagan falta para que la tabla quede igual de llena
    const { setBlankRows } = store;
    useEffect(() => {
        setBlankRows?.(blankRowsFor(rowScale.value));
    }, [setBlankRows, rowScale.value]);

    return (
        <>
            {/*  Las pestañas a la izquierda; a la derecha los totales del día ('ml-auto' los empuja) y, tras
                 una raya, el botón de limpiar.  */}
            <RegisterBar>
                <RegisterViewTabs view={view} onChange={setView} />

                {/*  El turno de ahora, como un bombillo: solo señala; cada rotación toma el suyo por su Ocupa y
                     lo fija el servidor con el horario del local (pedido del usuario, 2026-12-05)  */}
                <ShiftLamp shift={shift} changeAt={shiftChange} />

                {/*  El nombre del local, centrado en el hueco que queda (pedido del usuario)  */}
                <RegisterEstablishment name={establishment?.name} />

                {/*  Rotaciones y toques de gerente del día, sumando Registros y Mesas (pedido del usuario: en el
                     sitio de cómo iba la lectura de la IA, que ya se ve en el «Registro de la inferencia»)  */}
                <RegisterTotals records={store.records} saved={saved} managers={managers} />

                {/*  Cómo va la subida en vivo de Mesas: en vivo, subiendo, o sin conexión con cuántas sin subir  */}
                <SyncStatus status={store.sync.status} />

                <span aria-hidden='true' className='shrink-0 w-px h-5 mx-1 bg-jx-regla2' />

                <ClearButton onClear={clearRegister} pending={rowsInUse} />
            </RegisterBar>

            {/*  «Registros»: las rotaciones guardadas de hoy, que aquí se pueden corregir  */}
            <RegisterTabPanel visible={view === 'registros'}>
                <RegisterSaved
                    saved={saved}
                    establishmentName={establishment?.name}
                    attentionLimit={attention}
                    cleaningLimit={cleaning}
                    onRetry={loadSaved}
                    onEdit={editSaved}
                    onAddTouch={addSavedTouch}
                    onDeleteTouch={deleteSavedTouch}
                    onDelete={deleteSaved}
                    onAddProcess={addSavedProcess}
                    isOwn={isOwnSaved}
                    verifications={verificationMarks?.byId}
                    editNotice={editNotice}
                    managers={managers}
                    onAddRotation={addRecoveredHere}
                    defaultShift={shift}
                    shiftOf={shiftOf}
                    dishOptions={dishTypes.options}
                    dishTypes={dishTypes}
                />
            </RegisterTabPanel>

            {/*  LA TABLA SOLO SE REPINTA CUANDO CAMBIA ALGUNA DE SUS PROPS ('memo'). Por eso aquí no se
                 le pasa ninguna función escrita en línea ni ningún objeto armado en el sitio: serían
                 nuevos en cada pintado y la repintarían siempre.

                 Los seis últimos datos son para cuando está VACÍA: con ellos dice por qué, en vez de
                 enseñar filas en blanco que lo mismo son «todo bien» que «no leo».  */}
            <RegisterTabPanel visible={view === 'mesas'}>
                {/*  Buscar una mesa, qué mostrar y cómo ordenar (RegisterToolbar). Con mesas ocultas, la tecla que las devuelve.  */}
                <RegisterToolbar
                    view={tableView.view}
                    counts={tableView.counts}
                    onQuery={tableView.setQuery}
                    onClearQuery={tableView.clearQuery}
                    onShow={tableView.setShow}
                    onSort={tableView.setSort}
                    onOnlyMine={tableView.setOnlyMine}
                    rowScale={rowScale}
                    hidden={tableView.hidden}
                    onShowHidden={showHidden}
                />

                <RegisterTable
                    records={store.records}
                    rowScale={rowScale.value}
                    rows={tableView.rows}
                    query={tableView.view.query}
                    sort={tableView.view.sort}
                    filtering={tableView.filtering}
                    emptyText={tableView.emptyText}
                    onResetFilters={tableView.resetFilters}
                    liveOrders={tracking.orders}
                    attentionLimit={attention}
                    cleaningLimit={cleaning}
                    attentionOrigin={attentionOrigin}
                    cleaningOrigin={cleaningOrigin}
                    writeRecord={store.writeRecord}
                    writeProcess={store.writeProcess}
                    writeListOpen={store.writeListOpen}
                    addProcess={store.addProcess}
                    deleteProcess={store.deleteProcess}
                    clearRecord={store.clearRecord}
                    closeRecord={store.closeRecord}
                    addTouch={store.addTouch}
                    writeTouch={store.writeTouch}
                    deleteTouch={store.deleteTouch}
                    onReportDelay={reportDelay}
                    hasReading={Boolean(reading.diagnosis)}
                    readingError={reading.diagnosis?.error || ''}
                    censusing={tracking.censusing}
                    censusReadings={tracking.censusReadings}
                    censusLength={tracking.censusLength}
                    alreadyThere={tracking.alreadyThere.size}
                    managers={managers}
                    establishmentId={establishment?._id}
                    people={store.sync.people}
                    pendingIds={store.sync.pendingIds}
                    stale={stale}
                    hiddenRows={hiddenRows}
                    dishTypes={dishTypes}
                    novelties={linkedNovelties}
                    verifications={verificationMarks?.byClient}
                    justVerified={justVerified}
                />

                {/*  Lo que se está viendo: cuántas filas, cuántas ocultas y en qué orden  */}
                <RegisterViewSummary view={tableView.view} shown={tableView.shown} inUse={tableView.inUse} hidden={tableView.hidden.count} filtering={tableView.filtering} />
            </RegisterTabPanel>

            {/*  «Croquis»: el plano del local, solo para mirar y memorizar las mesas (nada en vivo)  */}
            <RegisterTabPanel visible={view === 'croquis'}>
                <RegisterFloorPlan establishment={establishment} active={view === 'croquis'} />
            </RegisterTabPanel>
        </>
    );
}
