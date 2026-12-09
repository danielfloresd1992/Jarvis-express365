import RegisterStaleRow from './RegisterStaleRow.jsx';
import LockIcon from './LockIcon.jsx';
import MenuIcon from '../../../contextMenu/icons.jsx';
import { dayText, shortDayText } from '../../../../libs/tickets/staleRecords.js';


/*  LAS PENDIENTES DE DÍAS ANTERIORES, APARTE (propuesta «B», elegida por el usuario)
 *
 *  Arriba de Mesas, antes de las rotaciones de hoy: un bloque en amarillo pálido con las rotaciones que se quedaron
 *  sin guardar en un día operativo que ya pasó. Su cabecera dice cuántas son, de qué día y que son de solo lectura,
 *  con «Guardar las N» y «Eliminar las N»; cada fila tiene además su papelera y su disquete (RegisterStaleRow).
 *  Debajo, la raya de «Hoy» separa las del turno. Resuelto el bloque, desaparece.
 *
 *  OCULTARLAS (pedido del usuario, 2026-12-09), sin guardarlas ni eliminarlas y solo en este equipo:
 *
 *      una      clic derecho en su fila › «Ocultar la mesa». Sale del bloque, y junto al título aparece en ocre
 *               «Mostrar N ocultas», la misma tecla que en la barra de herramientas, que las devuelve todas.
 *      todas    «Ocultar» pliega el bloque en una sola barra, y «Mostrar las N» lo despliega. La barra no se quita:
 *               siguen pendientes, y así se ve cuántas.
 *
 *  Con alguna oculta, «Guardar las N» y «Eliminar las N» cuentan solo las que se ven: son las que hacen.
 *  Las teclas llevan el ojo del menú contextual (MenuIcon), el mismo de «Ocultar la mesa».
 *
 *  La lógica —cuáles son, guardar, eliminar, preguntar, ocultar— es de useStaleRotations; esto solo pinta. Su
 *  aspecto va en las clases 'register-stale…' de registers.css.
 */


/*  @param {object}  stale         lo de useStaleRotations: { records, visible, hiddenCount, days, today, busy, notice,
 *                                 hidden, hide, show, hideOne, saveOne, saveAll, deleteOne, deleteAll }
 *  @param {object}  grid          la rejilla de la tabla (tableGrid)
 *  @param {Array}   managers      los botones de los gerentes del local (managers.js): para su columna y para ver la
 *                                 lista de toques de cada fila
 */
export default function RegisterStaleBlock({ stale, grid, managers = [] }) {

    const { records, days, today, busy, notice } = stale;
    const count = records.length;
    if (count === 0) return null;

    const all = count === 1 ? 'la rotación' : `las ${count}`;
    const from = days.length === 1 ? `Del ${dayText(days[0])}` : `De ${days.map(shortDayText).join(', ')}`;
    const title = `${count === 1 ? 'Una rotación' : `${count} rotaciones`} de ${days.length === 1 ? 'un día anterior' : 'días anteriores'} sin guardar`;

    //  OCULTO: una sola barra, con cuántas siguen pendientes y la tecla para volver a verlas
    if (stale.hidden && stale.show) {
        return (
            <section className='register-stale register-stale--hidden' aria-label='Rotaciones de días anteriores sin guardar, ocultas'>
                <div className='register-stale__head' title='Ocultas solo en este equipo: siguen sin guardar'>
                    <span className='register-stale__badge'><LockIcon size={13} /></span>
                    <div className='register-stale__text'>
                        <span className='register-stale__title'>
                            {title} <span className='register-stale__hidden-mark'>· {count === 1 ? 'oculta' : 'ocultas'}</span>
                        </span>
                        {notice && <span className='register-stale__notice' role='alert'>{notice}</span>}
                    </div>
                    <button type='button' className='register-stale-key register-stale-key--show' onClick={stale.show}>
                        <MenuIcon name='eye' size={14} />
                        Mostrar {all}
                    </button>
                </div>
            </section>
        );
    }

    // shown = «las que se ven»: todas, salvo las que este equipo ocultó una a una. hiddenCount = cuántas se ocultaron.
    const shown = stale.visible ?? records;
    const hiddenCount = stale.hiddenCount ?? 0;

    // these = «las que hacen las teclas de la cabecera», que son las que se ven; aside = «lo que se dice de las ocultas»
    const these = shown.length === 1 ? 'la rotación' : `las ${shown.length}`;
    const aside = hiddenCount === 0 ? undefined : hiddenCount === 1 ? 'La oculta no entra' : `Las ${hiddenCount} ocultas no entran`;

    // unsavable = «cuántas no se pueden guardar en su día» (les falta la mesa o la hora de Ocupa): esas se traen a hoy.
    // A una verificada en Client365 no se le pide Ocupa (stale.problemOf): esa se guarda
    const unsavable = stale.bringOne ? shown.filter(record => stale.problemOf(record)).length : 0;

    return (
        <section className='register-stale' aria-label='Rotaciones de días anteriores sin guardar'>

            <div className='register-stale__head'>
                <span className='register-stale__badge'><LockIcon size={15} /></span>
                <div className='register-stale__text'>
                    {/*  El título y, con alguna oculta, la tecla en ocre que las devuelve (la de la barra de herramientas)  */}
                    <span className='register-stale__title-row'>
                        <span className='register-stale__title'>{title}</span>
                        {
                            hiddenCount > 0 && stale.show && (
                                <button
                                    type='button'
                                    className='register-hidden-key register-hidden-key--small'
                                    onClick={stale.show}
                                    title={`${hiddenCount === 1 ? 'Oculta' : 'Ocultas'} solo en este equipo: siguen sin guardar. Pulsa para volver a ${hiddenCount === 1 ? 'verla' : 'verlas'}.`}
                                >
                                    <MenuIcon name='eye' size={13} />
                                    Mostrar {hiddenCount === 1 ? '1 oculta' : `${hiddenCount} ocultas`}
                                </button>
                            )
                        }
                    </span>
                    <span className='register-stale__sub'>
                        {from} · solo lectura: {count === 1 ? 'guárdala o elimínala' : 'guárdalas o elimínalas'}
                        {unsavable > 0 && ` · ${unsavable === 1 ? 'a la que le falta' : `a las ${unsavable} que les falta`} la hora de Ocupa, ${unsavable === 1 ? 'tráela' : 'tráelas'} a hoy (↩) para completarla${unsavable === 1 ? '' : 's'}`}
                    </span>
                    {notice && <span className='register-stale__notice' role='alert'>{notice}</span>}
                </div>
                <button type='button' className='register-stale-key register-stale-key--save' onClick={stale.saveAll} disabled={busy} title={aside && `${aside}: solo se guardan las que se ven`}>
                    {busy ? 'Guardando…' : `Guardar ${these}`}
                </button>
                <button type='button' className='register-stale-key register-stale-key--delete' onClick={stale.deleteAll} disabled={busy} title={aside && `${aside}: solo se eliminan las que se ven`}>
                    Eliminar {these}
                </button>
                {
                    stale.hide && (
                        <button
                            type='button'
                            className='register-stale-key register-stale-key--hide'
                            onClick={stale.hide}
                            title='Plegar el bloque sin guardarlas ni eliminarlas. Solo en este equipo: «Mostrar» las vuelve a enseñar.'
                        >
                            <MenuIcon name='eyeOff' size={14} />
                            Ocultar
                        </button>
                    )
                }
            </div>

            {
                shown.map(record => (
                    <RegisterStaleRow
                        key={record.id}
                        record={record}
                        grid={grid}
                        managers={managers}
                        showDay={days.length > 1}
                        problem={stale.problemOf(record)}
                        verified={stale.isVerified(record)}
                        busy={busy}
                        onSave={stale.saveOne}
                        onBringToToday={stale.bringOne}
                        onDelete={stale.deleteOne}
                        onHide={stale.hideOne ?? undefined}
                    />
                ))
            }

            <div className='register-stale__today'>
                <span className='register-stale__today-dot' aria-hidden='true' />
                Hoy · {dayText(today)}
            </div>

        </section>
    );
}
