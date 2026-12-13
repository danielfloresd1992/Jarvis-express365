import { TICKET_MODES } from '../../../../libs/inference/ticketMode.js';


// TicketModeButtons = «dos interruptores en la barra de la tablet para filtrar cómo entran los tickets»
//   1) '#'       → todos los tickets entran como '#ticket' (sin número de mesa)
//   2) '# tachado' → ignora los tickets sin número de mesa ('#' / Take Out)
// Son excluyentes entre sí: pulsar el que ya está activo devuelve al modo normal ('all').
function TicketModeButtons({ mode, onChange }) {

    const forceTicketActive = mode === TICKET_MODES.forceTicket;
    const tablesOnlyActive = mode === TICKET_MODES.tablesOnly;

    const toggleForceTicket = () => {
        onChange(forceTicketActive ? TICKET_MODES.all : TICKET_MODES.forceTicket);
    };

    const toggleTablesOnly = () => {
        onChange(tablesOnlyActive ? TICKET_MODES.all : TICKET_MODES.tablesOnly);
    };

    const forceTicketLabel = forceTicketActive
        ? 'Todos los tickets entran como #ticket (sin mesa) — pulsa para volver al modo normal'
        : 'Poner todos los tickets como #número de ticket (sin número de mesa)';

    const tablesOnlyLabel = tablesOnlyActive
        ? 'Ignorando tickets sin número de mesa (# / Take Out) — pulsa para volver al modo normal'
        : 'Ignorar tickets sin número de mesa (# / Take Out)';

    return (
        <>
            <button
                type="button"
                className={`vt-icono ${forceTicketActive ? 'vt-icono--activo' : ''}`}
                onClick={toggleForceTicket}
                title={forceTicketLabel}
                aria-label={forceTicketLabel}
                aria-pressed={forceTicketActive}
            >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="9" x2="20" y2="9" />
                    <line x1="4" y1="15" x2="20" y2="15" />
                    <line x1="10" y1="3" x2="8" y2="21" />
                    <line x1="16" y1="3" x2="14" y2="21" />
                </svg>
            </button>

            <button
                type="button"
                className={`vt-icono ${tablesOnlyActive ? 'vt-icono--activo' : ''}`}
                onClick={toggleTablesOnly}
                title={tablesOnlyLabel}
                aria-label={tablesOnlyLabel}
                aria-pressed={tablesOnlyActive}
            >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="9" x2="20" y2="9" />
                    <line x1="4" y1="15" x2="20" y2="15" />
                    <line x1="10" y1="3" x2="8" y2="21" />
                    <line x1="16" y1="3" x2="14" y2="21" />
                    <line x1="3" y1="3" x2="21" y2="21" strokeWidth="2.4" />
                </svg>
            </button>
        </>
    );
}


export { TicketModeButtons };
