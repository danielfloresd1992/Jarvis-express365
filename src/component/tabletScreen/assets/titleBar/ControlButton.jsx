// ControlButton = «interruptor para controlar la tablet con el ratón desde el espejo»
// Desactivado por defecto para evitar toques accidentales sobre Toast.
function ControlButton({ active, onToggle }) {
    const label = active
        ? 'Control con ratón activo — pulsa para desactivar'
        : 'Controlar la tablet con el ratón';

    return (
        <button
            type='button'
            className={`vt-icono ${active ? 'vt-icono--activo' : ''}`}
            onClick={onToggle}
            aria-pressed={active}
            aria-label={label}
            title={label}
        >
            <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                <path d='M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2' />
                <path d='M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2' />
                <path d='M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8' />
                <path d='M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15' />
            </svg>
        </button>
    );
}


// TabletNavBar = «barra de navegación estilo Android (◁ ○ ▢) cuando el control táctil está activo»
function TabletNavBar({ onKey }) {
    return (
        <div className='vt-android-nav' role='toolbar' aria-label='Navegación de la tablet'>
            <button type='button' className='vt-android-nav__btn' onClick={() => onKey(4)} title='Atrás' aria-label='Atrás'>
                <svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                    <polygon points='17 4 6 12 17 20 17 4' />
                </svg>
            </button>
            <button type='button' className='vt-android-nav__btn' onClick={() => onKey(3)} title='Inicio' aria-label='Inicio'>
                <svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' aria-hidden='true'>
                    <circle cx='12' cy='12' r='7.5' />
                </svg>
            </button>
            <button type='button' className='vt-android-nav__btn' onClick={() => onKey(187)} title='Apps recientes' aria-label='Recientes'>
                <svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                    <rect x='5' y='5' width='14' height='14' rx='2.5' />
                </svg>
            </button>
        </div>
    );
}


export { ControlButton, TabletNavBar };
