import { esMesaDeVerdad } from '../tickets/claveDeTicket.js';


/*  MODOS DE FILTRADO DE TICKETS DE LA TABLET
 *
 *  Permite elegir cómo entran al registro los tickets leídos por la IA:
 *
 *      all          normal: las mesas con su número ('14') y los pedidos sin mesa con '#ticket' ('#138')
 *      forceTicket  todos los tickets entran como '#ticket' (procesos sin número de mesa)
 *      tablesOnly   solo tickets con número de mesa real; ignora los sin mesa / Take Out ('#ticket')
 */

export const TICKET_MODES = {
    all: 'all',
    forceTicket: 'forceTicket',
    tablesOnly: 'tablesOnly',
};


// normalizeTicketMode = «asegurar que el modo sea uno de los válidos»
export function normalizeTicketMode(mode) {
    if (mode === TICKET_MODES.forceTicket || mode === TICKET_MODES.tablesOnly) return mode;
    return TICKET_MODES.all;
}


// ticketDigitsOf = «las cifras del número de ticket», ya vengan en 'ticket' o en '#142'
function ticketDigitsOf(ticket) {
    const direct = String(ticket?.ticket ?? '').replace(/\D/g, '');
    if (direct) return direct;

    const fromTable = String(ticket?.mesa ?? '').trim().match(/^#\s*(\d+)$/)?.[1] ?? '';
    return fromTable;
}


// applyTicketMode = «aplicar el modo de tickets elegido en la tablet»
// PURA. Recibe la lista de tickets leídos y el modo; devuelve la lista transformada o filtrada.
export function applyTicketMode(tickets, mode) {
    if (!Array.isArray(tickets) || tickets.length === 0) return Array.isArray(tickets) ? tickets : [];

    const activeMode = normalizeTicketMode(mode);
    if (activeMode === TICKET_MODES.all) return tickets;

    if (activeMode === TICKET_MODES.tablesOnly) {
        return tickets.filter(ticket => esMesaDeVerdad(ticket?.mesa));
    }

    if (activeMode === TICKET_MODES.forceTicket) {
        const result = [];
        for (const ticket of tickets) {
            const digits = ticketDigitsOf(ticket);
            if (!digits) continue;
            result.push({
                ...ticket,
                ticket: digits,
                mesa: `#${digits}`,
                mesaFiable: false,
            });
        }
        return result;
    }

    return tickets;
}
