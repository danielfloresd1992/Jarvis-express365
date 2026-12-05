import { localOperationalDay, isDayKey } from '../date_time/operationalDay.js';


/*  EL TURNO DE UNA ROTACIÓN: DIURNO O NOCTURNO, POR SU HORA DE OCUPA (pedido del usuario, 2026-12-05)
 *
 *  Lo decide el SERVIDOR con el horario del local: «el horario creado define la regla en el servidor»
 *  (api_jarvis365, rotation/rotationShift.lib.js). Cada día de la semana tiene su cambio de turno (Schedules.shiftChange),
 *  y una rotación cuya Ocupa es de ese cambio en adelante es nocturna.
 *
 *  El horario está en la hora del servidor y Ocupa en la del local (la de Windows). Fuera del invierno van a la par; en
 *  invierno un local de USA va una hora por detrás, y el servidor usa el cambio de turno de invierno, una hora más tarde
 *  en su reloj: 17:00 → 18:00. Para el operador es siempre la misma hora —«en las rotaciones siempre van a ser las del
 *  nocturno las que tengan después de las 17:00, pero el servidor debe decidir si es 17 o 18»—, así que aquí basta el
 *  cambio de turno del horario NORMAL, leído en la hora del local.
 *
 *  Esto es solo para que Mesas lo sepa al momento, sin esperar a la API: el bombillo de la barra (ShiftLamp) y el turno
 *  de cada rotación mientras se trabaja (stampShift). Lo que la API decida es lo que vale, y Mesas lo adopta.
 *
 *  Sin horario, o sin cambio de turno ese día, el corte es a las 17:00 (DEFAULT_SHIFT_CHANGE). Todo es puro.
 */


// DEFAULT_SHIFT_CHANGE = «el cambio de turno si el local no tiene horario», en la hora del local
export const DEFAULT_SHIFT_CHANGE = '17:00';

// OPERATIONAL_DAY_STARTS = «cuándo empieza el día operativo de Mesas», en minutos: las 08:00 (localOperationalDay)
const OPERATIONAL_DAY_STARTS = 8 * 60;

// DAY_MINUTES = «un día entero», en minutos
const DAY_MINUTES = 24 * 60;


// minutesOf = «una hora 'HH:MM' o 'HH:MM:SS' en minutos desde la medianoche», o null si no es una hora
function minutesOf(time) {
    const match = String(time ?? '').trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

// weekdayOf = «el día de la semana de un día operativo 'AAAA-MM-DD'» (0 = domingo … 6 = sábado, como el horario)
const weekdayOf = (day) => new Date(`${day}T00:00:00.000Z`).getUTCDay();


// shiftChangeOn = «a qué hora empieza el nocturno ese día», 'HH:MM' en la hora del local: el cambio de turno del
// horario normal para ese día de la semana, o DEFAULT_SHIFT_CHANGE. Sin día, el de hoy.
export function shiftChangeOn(schedule, day = localOperationalDay(new Date())) {
    const weekday = weekdayOf(isDayKey(day) ? day : localOperationalDay(new Date()));
    const change = (Array.isArray(schedule?.shiftChange) ? schedule.shiftChange : []).find(item => Number(item?.dayMonitoring) === weekday);
    return minutesOf(change?.at) === null ? DEFAULT_SHIFT_CHANGE : String(change.at).slice(0, 5);
}


// shiftOfOccupies = «el turno de una rotación por su hora de Ocupa»: 'day', 'night', o null sin Ocupa (un pedido para
// llevar, o todavía sin escribir). 'day' es su día operativo ('AAAA-MM-DD'); sin él, el de hoy. Una Ocupa de pasada la
// medianoche (antes de las 08:00) es todavía la noche de su día: nocturna.
export function shiftOfOccupies(hourOccupies, day, schedule) {
    const occupies = minutesOf(hourOccupies);
    if (occupies === null) return null;

    let change = minutesOf(shiftChangeOn(schedule, day));
    if (change < OPERATIONAL_DAY_STARTS) change += DAY_MINUTES;

    const inDay = occupies < OPERATIONAL_DAY_STARTS ? occupies + DAY_MINUTES : occupies;
    return inDay >= change ? 'night' : 'day';
}


// shiftAt = «el turno de ahora»: el que tendría una rotación con Ocupa en este momento (el bombillo de la barra)
export const shiftAt = (now, schedule) => shiftOfOccupies(now.toTimeString().slice(0, 8), localOperationalDay(now), schedule) ?? 'day';
