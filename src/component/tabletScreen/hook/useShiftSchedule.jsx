import { useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { ReactReduxContext } from 'react-redux';
import { getSchedule } from '../../../libs/fetch_data/establishmentFetching.js';


/*  EL HORARIO DEL LOCAL, PARA EL TURNO DE LAS ROTACIONES (pedido del usuario, 2026-12-05)
 *
 *  De él sale a qué hora empieza el nocturno cada día (libs/tickets/rotationShift.js): el bombillo de la barra y el
 *  turno de cada rotación mientras se trabaja. El que manda es el servidor, con este mismo horario.
 *
 *  DE DÓNDE SALE, como los tiempos de servicio (useTimeServices):
 *
 *      1. De Redux (state.establishment.schedule), en la ventana principal: Home pide el local entero al elegirlo,
 *         con el horario dentro (getEstablishmentByIdFull). Solo si ese local es el de la sesión.
 *      2. De la API (getSchedule, GET /schedule/idLocal=<_id>), si no: en la ventana flotante, que no monta Redux, o
 *         mientras Home todavía no lo trajo. Se vuelve a pedir cada media hora, por si lo cambian en Client365.
 *
 *  Sin horario, o si falla, es null, y el nocturno empieza a las 17:00 (DEFAULT_SHIFT_CHANGE).
 */


// REFRESH_MS = «cada cuánto se vuelve a pedir el horario a la API»
const REFRESH_MS = 30 * 60_000;

// noStore = «suscribirse a nada»: para cuando no hay Redux (la ventana flotante)
const noStore = () => () => {};


// useShiftSchedule = «el horario del local de la sesión»: el documento de Schedules, o null
// Recibe: establishmentId, el _id del local de la sesión (o nada, si todavía no se eligió).
function useShiftSchedule(establishmentId) {

    //  1. Redux, si hay. useSyncExternalStore y no useSelector: este hook también corre donde no hay Redux.
    const reduxStore = useContext(ReactReduxContext)?.store ?? null;
    const reduxEstablishment = useSyncExternalStore(
        reduxStore ? reduxStore.subscribe : noStore,
        () => reduxStore?.getState().establishment ?? null
    );
    const fromRedux = reduxEstablishment?._id && reduxEstablishment._id === establishmentId && reduxEstablishment.schedule
        ? reduxEstablishment.schedule
        : null;

    //  2. La API, solo si Redux no lo tiene
    const [fromApi, setFromApi] = useState(null);

    useEffect(() => {
        setFromApi(null);
        if (!establishmentId || fromRedux) return undefined;

        // current = «esta petición sigue siendo la que vale»: si se cambia de local antes de que conteste, la vieja no pisa
        let current = true;
        const load = () => getSchedule(establishmentId)
            .then(answer => { if (current) setFromApi(answer); })
            .catch(error => console.log('No se pudo traer el horario del local:', error?.message ?? error));

        load();
        const timer = setInterval(load, REFRESH_MS);
        return () => { current = false; clearInterval(timer); };
    }, [establishmentId, fromRedux]);

    return fromRedux ?? fromApi;
}


export { useShiftSchedule };
