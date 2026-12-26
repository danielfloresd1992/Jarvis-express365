import plate from '../../../../public/ico/restaurant/restaurant.svg';
import serviseSvg from '../../../../public/ico/cleaning_services/cleaning_services.svg';
import book from '../../../../public/ico/menubook/menubook.svg';
import food from '../../../../public/ico/food.svg';
import tablet from '../../../../public/ico/tablet/tablet.svg';
import touchTablet from '../../../../public/ico/icons8-panel-táctil-100.png';
import tiketIco from '../../../../public/ico/icons8-boleto-100.png'
import { useState, useEffect, Suspense } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { showBoxModal } from '../../../store/slices/boxModal.js';
import { selectProcessRegister } from '../../../store/slices/establishment.js';
import { lazyWithRetry } from '../../../libs/lazyWithRetry.js';
import { LimiteDeError } from '../../LimiteDeError.jsx';


/*  LOS FORMULARIOS DE DEMORAS SE CARGAN CON 'lazyWithRetry' (pedido del usuario, 2026-12-05)
 *
 *  Cada uno se descarga la primera vez que se abre, con reintentos automáticos si falla la carga del módulo
 *  y protegido por LimiteDeError para no derribar Mesas ni el resto de la aplicación.
 */

const DivAttention = lazyWithRetry(() => import('./first_attention/Div_first_attention.jsx'), 'DivAttention');
const DelayDish = lazyWithRetry(() => import('./delayDish/DelayDish.jsx'), 'DelayDish');
const Divclear = lazyWithRetry(() => import('./clean/DivClear.jsx'), 'Divclear');
const Servises = lazyWithRetry(() => import('./servise/servise.jsx'), 'Servises');
const TabletDelay = lazyWithRetry(() => import('./tablet/tablet.jsx'), 'TabletDelay');
const TabletTouch = lazyWithRetry(() => import('./tabletTouch/tablet_touch.jsx'));
const ErrorTiket = lazyWithRetry(() => import('./error_tiket/ErrorTiket.jsx'));
const NoComanda = lazyWithRetry(() => import('./no_comanda/NoComanda.jsx'));



/*  @param {object} reporteDemora  un reporte que llegó del register de la tablet (su reloj rojo).
 *                                 Cuando viene, se abre directamente SU formulario con sus
 *                                 datos ya puestos: el de primera atención o, si su 'tipo' es
 *                                 'limpieza', el de limpieza (ver tipoDe). Si es 'tablet', el de
 *                                 la demora de preparación de un pedido (el icono de cocina). Si
 *                                 es 'tablet-touch', el de «Marcada antes de estar listo», que se
 *                                 pide desde el menú contextual de un proceso de Mesas.
 *
 *                                 Mientras ese reporte está abierto, el menú de botones
 *                                 NO se enseña (pedido del usuario): se viene a reportar
 *                                 esa demora, y solo está su formulario. Al enviarlo
 *                                 (resetTitle) el panel de Demoras se cierra entero; con
 *                                 la ✕ de arriba, también.
 *
 *                                 Sin él —el caso de siempre, cuando alguien entra a
 *                                 Demoras a mano— esto se comporta exactamente igual
 *                                 que antes: el menú de botones, sin nada elegido.
 */


// tipoDe = «qué formulario pide un reporte»: su 'tipo' ('primera atención', 'limpieza', 'tablet' o 'tablet-touch', los
// mismos 'id' de los botones de abajo). Sin 'tipo' es de primera atención: así llegaban todos antes de existir la limpieza, también
// los de una ventana flotante sin actualizar.
const tipoDe = (reporte) => reporte?.tipo ?? 'primera atención';


/*  CON EL REGISTRO DE PROCESOS ACTIVO, PRIMERA ATENCIÓN, LIMPIEZA, TABLET Y «MARCADA ANTES DE ESTAR LISTO» SE REPORTAN
 *  DESDE MESAS (pedido del usuario)
 *
 *  Allí cada demora sale de su fila: la de primera atención y la de limpieza, con el reloj rojo de su duración; la de
 *  preparación (el formulario «Tablet»), con el icono de cocina de su proceso; y «Marcada antes de estar listo», con el
 *  clic derecho sobre el pedido (su menú contextual, rowMenu.js). El formulario llega con la mesa, el ticket y las
 *  horas puestas, y la novedad queda apuntada en su rotación (firstAttentionDelay / cleaningDelay) o en su proceso
 *  (preparationDelay / earlyMarkDelay). Reportarlas a mano desde aquí las dejaría sueltas. Así
 *  que, con el registro activo, esos cuatro botones del menú van apagados —con un candado y la nota «Desde Mesas»— y al
 *  pulsarlos solo dicen dónde se hace. El reporte que llega de Mesas no pasa por estos botones: abre su formulario
 *  directamente, y sigue funcionando igual.
 */

// FROM_TABLES = «los botones que, con el registro de procesos activo, se reportan desde Mesas», y desde dónde de la fila
const FROM_TABLES = {
    'primera atención': 'con el reloj rojo de la fila',
    limpieza: 'con el reloj rojo de la fila',
    tablet: 'con el icono de cocina del pedido',
    'tablet-touch': 'con el clic derecho sobre el pedido',
};

// FROM_TABLES_MESSAGE = «lo que se le dice a quien pulsa uno de ellos»
const FROM_TABLES_MESSAGE = 'Con el registro de procesos activo, estas demoras se reportan desde Mesas:\n\n· Primera atención y limpieza, en la fila de la mesa, con el reloj rojo de su duración.\n· Tablet (la demora de preparación), en el pedido, con el icono de cocina de su duración.\n· Marcada antes de estar listo, en el pedido: clic derecho sobre él (o la tecla Menú con su celda elegida) y «Marcada antes de estar listo».\n\nAsí el reporte lleva la mesa, el ticket y las horas ya puestas, y queda unido a su rotación.';


function Delay({ titlesJson, awaitWindow, boxModal, reset, reporteDemora, onReporteCerrado }) {

    let [title, setTitle] = useState(reporteDemora ? tipoDe(reporteDemora) : []);


    /*  DE DÓNDE VINO LO QUE ESTÁ ABIERTO
     *
     *  Esto es lo que separa un formulario precargado de uno en blanco, y hace falta
     *  llevarlo aparte del título: los dos casos abren la MISMA pantalla.
     *
     *  Sin esta distinción, después de un reporte desde la tablet cualquier entrada a
     *  mano en 'Primera atención' salía rellena con la mesa y las horas del reporte
     *  anterior. Entrar a mano tiene que dar siempre un formulario vacío.
     */
    const [reporteActivo, setReporteActivo] = useState(reporteDemora ?? null);


    //  Si llega OTRO reporte con el formulario ya abierto, hay que volver a elegir:
    //  el estado inicial solo se lee al montar, y este componente ya está montado.
    useEffect(() => {
        if (!reporteDemora) return;
        setTitle(tipoDe(reporteDemora));
        setReporteActivo(reporteDemora);
    }, [reporteDemora?.id]);


    // datosPara = «los datos del reporte para ese formulario»: solo si el reporte es suyo. Un reporte de limpieza
    // no rellena el de primera atención, ni al revés.
    const datosPara = (tipo) => (reporteActivo && tipoDe(reporteActivo) === tipo ? reporteActivo : null);


    // processRegister = «el local tiene activado el registro de procesos» (selectProcessRegister, en el slice del
    // local): la misma regla con que Main enseña o no Mesas, así los botones solo se bloquean cuando Mesas está a la
    // vista para reportar desde allí.
    const processRegister = useSelector(selectProcessRegister);

    const dispatch = useDispatch();

    // fromTables = «este botón se reporta desde Mesas»: bloqueado aquí
    const fromTables = (id) => processRegister && id in FROM_TABLES;

    //  Un clic en cualquiera de los botones es una elección a mano, y por tanto empieza
    //  de cero: se suelta el reporte que hubiera precargado. Si el botón se reporta desde
    //  Mesas, no abre nada: dice dónde se hace (con el BoxModal de la aplicación).
    const elegirAMano = (id) => {
        if (fromTables(id)) {
            dispatch(showBoxModal({ tone: 'warning', title: 'Se reporta desde Mesas', message: FROM_TABLES_MESSAGE }));
            return;
        }
        setReporteActivo(null);
        setTitle(id);
    };




    if (titlesJson.length < 1) return null;

    const render = text => {
        switch (text) {
            case 'primera atención': return <DivAttention key={datosPara('primera atención')?.id ?? 'manual'} awaitWindow={awaitWindow} boxModal={boxModal} reset={resetTitle} title={titlesJson[0]} datosIniciales={datosPara('primera atención')} />;
            case 'limpieza': return <Divclear key={datosPara('limpieza')?.id ?? 'manual'} awaitWindow={awaitWindow} boxModal={boxModal} reset={resetTitle} title={titlesJson[1]} datosIniciales={datosPara('limpieza')} />;
            case 'servicio': return <Servises awaitWindow={awaitWindow} boxModal={boxModal} reset={resetTitle} title={titlesJson[2]} />;
            case 'plato': return <DelayDish awaitWindow={awaitWindow} boxModal={boxModal} reset={resetTitle} title={titlesJson[3]} />;
            case 'tablet': return <TabletDelay key={datosPara('tablet')?.id ?? 'manual'} awaitWindow={awaitWindow} boxModal={boxModal} reset={resetTitle} title={titlesJson[4]} datosIniciales={datosPara('tablet')} />;
            case 'tablet-touch': return <TabletTouch key={datosPara('tablet-touch')?.id ?? 'manual'} awaitWindow={awaitWindow} boxModal={boxModal} reset={resetTitle} title={titlesJson.filter(item => item._id === '67893e1e35aa90710e005d09')} datosIniciales={datosPara('tablet-touch')} />
            case 'tablet-tiket': return <ErrorTiket awaitWindow={awaitWindow} boxModal={boxModal} reset={resetTitle} title={titlesJson.filter(item => item._id === '67fe7590e3a4f498308de7e1')} />;
            case 'tablet-no-comanda': return <NoComanda awaitWindow={awaitWindow} boxModal={boxModal} reset={resetTitle} title={titlesJson.filter(item => item._id === '6a70d377003e6d1c9effbc76')} />;
            default: null;
                break;
        }
    };

    /*  La novedad se envió (el servidor contestó 200): se cierra el panel de Demoras entero.
     *
     *  Lo llaman los formularios de abajo como 'reset', solo después de enviar. Antes volvía al
     *  menú de botones; ahora cierra el panel, como la ✕ de arriba (pedido del usuario): se
     *  vino a reportar una demora y ya está reportada. Lo que queda abierto es el aviso de
     *  «Entregada con éxito» (boxModal.sent, SentNovelty), que vive fuera del panel.
     *
     *  Se avisa arriba de que el reporte se consumió: sin ese aviso, Home seguiría teniéndolo
     *  por abierto y el formulario se volvería a precargar al entrar la próxima vez. Y 'reset'
     *  (el selectNovelty de Home, por Main) con '' es lo que quita el panel.
     */
    const resetTitle = () => {
        setTitle(title = []);
        setReporteActivo(null);
        onReporteCerrado?.();
        reset('');
    };



    return (
        <>
            {/*  El menú de botones, salvo con un reporte del register abierto: entonces solo va su formulario  */}
            {
                !reporteActivo && (
                    <div className='delay-grid'>
                        <BottonSelection title='Primera atención'              ico={book}        id='primera atención'   event={elegirAMano} locked={fromTables('primera atención')} />
                        <BottonSelection title='Limpieza'                      ico={serviseSvg}  id='limpieza'           event={elegirAMano} locked={fromTables('limpieza')} />
                        <BottonSelection title='Servicio'                      ico={food}        id='servicio'           event={elegirAMano} />
                        <BottonSelection title='Entrega de plato'              ico={plate}       id='plato'              event={elegirAMano} />
                        <BottonSelection title='Tablet'                        ico={tablet}      id='tablet'             event={elegirAMano} locked={fromTables('tablet')} />
                        <BottonSelection title='Marcada antes de estar listo'  ico={touchTablet} id='tablet-touch'       event={elegirAMano} locked={fromTables('tablet-touch')} />
                        <BottonSelection title='Error de tiket'                ico={tiketIco}    id='tablet-tiket'       event={elegirAMano} />
                        <BottonSelection title='Plato no comandado'            ico='/ico/icons8-transaccion-rechazada-100.png' id='tablet-no-comanda' event={elegirAMano} />
                    </div>
                )
            }
            {/*  'Suspense' protegido con LimiteDeError: un fallo al cargar un formulario nunca tumba toda la app  */}
            <LimiteDeError key={String(title)}>
                <Suspense fallback={null}>
                    {render(title)}
                </Suspense>
            </LimiteDeError>
        </>
    );
}



/*  @param {boolean} locked  opcional. Se reporta desde Mesas: va apagado, con un candado y la nota «Desde Mesas».
 *                           Es 'aria-disabled' y no 'disabled' a propósito: así sigue enseñando su porqué al
 *                           pasar el ratón y, al pulsarlo, avisa (ver elegirAMano) en vez de no hacer nada.
 */
function BottonSelection({ title, ico, id, event, locked = false }) {
    return (
        <div className={`delay-btn-wrap ${locked ? 'delay-btn-wrap--locked' : ''}`}>
            <button
                className='delay-btn'
                id={id}
                type='button'
                onClick={e => event(e.currentTarget.id)}
                title={locked ? `${title}: se reporta desde Mesas, ${FROM_TABLES[id]}` : title}
                aria-disabled={locked || undefined}
            >
                <img
                    src={ico}
                    alt={title}
                    className='delay-btn-icon'
                />
                {
                    locked && (
                        <span className='delay-btn-lock' aria-hidden='true'>
                            <svg width='11' height='11' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.6' strokeLinecap='round' strokeLinejoin='round'>
                                <rect x='4' y='11' width='16' height='10' rx='2' />
                                <path d='M8 11V7a4 4 0 0 1 8 0v4' />
                            </svg>
                        </span>
                    )
                }
            </button>
            <span className='delay-btn-label'>{title}</span>
            {locked && <span className='delay-btn-note'>Desde Mesas</span>}
        </div>
    );
}







export { Delay };



