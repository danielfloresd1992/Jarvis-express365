import { useState } from 'react';
import { TICKET_MODES } from '../../../../libs/inference/ticketMode.js';
import { SIZE_PRESETS, DENSITY_PRESETS } from '../../../../libs/inference/tabletDisplay.js';


const MENU_OPTIONS = [
    {
        mode: TICKET_MODES.all,
        label: 'Modo normal',
        hint: 'Mesas con su número y Take Out con #',
    },
    {
        mode: TICKET_MODES.forceTicket,
        label: 'Todos con #ticket',
        hint: 'Sin número de mesa (solo #número)',
    },
    {
        mode: TICKET_MODES.tablesOnly,
        label: 'Ignorar sin mesa (#)',
        hint: 'Omitir tickets Take Out sin mesa',
    },
];


// TicketModeMenu = «menú desplegable (⋮) en la cabecera de la tablet para lectura de tickets y pantalla (resolución/DPI)»
// Se despliega al pasar el ratón (hover) o al pulsar el botón. Cuando hay un filtro activo, el botón ⋮ se marca en verde.
function TicketModeMenu({ mode, onChange, tablet = null, compact = true }) {

    const [opened, setOpened] = useState(false);
    const [customSize, setCustomSize] = useState('');
    const filtered = mode === TICKET_MODES.forceTicket || mode === TICKET_MODES.tablesOnly;
    const canAdjustDisplay = Boolean(tablet?.connected && !tablet?.simulated && tablet?.applyDisplaySize);

    const selectMode = (nextMode) => {
        const resolved = nextMode === mode && nextMode !== TICKET_MODES.all ? TICKET_MODES.all : nextMode;
        onChange(resolved);
        setOpened(false);
    };

    const submitCustomSize = async (event) => {
        event.preventDefault();
        if (!customSize.trim() || !tablet?.applyDisplaySize) return;
        const applied = await tablet.applyDisplaySize(customSize);
        if (applied) setCustomSize('');
    };

    const currentSize = tablet?.display?.size?.current || '';
    const sizeOverridden = Boolean(tablet?.display?.size?.override);
    const currentDensity = tablet?.display?.density?.current ?? null;
    const densityOverridden = Boolean(tablet?.display?.density?.override);

    const triggerTitle = mode === TICKET_MODES.forceTicket
        ? 'Opciones de tablet: todos con #ticket'
        : mode === TICKET_MODES.tablesOnly
            ? 'Opciones de tablet: ignorar sin mesa (#)'
            : 'Opciones de tablet';

    return (
        <div
            className={`vt-menu ${opened ? 'vt-menu--open' : ''}`}
            onMouseLeave={() => setOpened(false)}
        >
            <button
                type='button'
                className={`vt-icono ${compact ? 'vt-icono--pequeno' : ''} ${filtered ? 'vt-icono--activo' : ''}`}
                onClick={() => setOpened(current => !current)}
                aria-haspopup='menu'
                aria-expanded={opened}
                aria-label={triggerTitle}
                title={triggerTitle}
            >
                <svg width='15' height='15' viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'>
                    <circle cx='12' cy='5' r='2' />
                    <circle cx='12' cy='12' r='2' />
                    <circle cx='12' cy='19' r='2' />
                </svg>
            </button>

            <div className='vt-menu__bridge' role='menu' aria-label='Opciones de la tablet'>
                <div className='vt-menu__panel'>
                    <span className='vt-menu__title'>Lectura de tickets</span>
                    {MENU_OPTIONS.map((option) => {
                        const active = mode === option.mode;
                        return (
                            <button
                                key={option.mode}
                                type='button'
                                role='menuitemradio'
                                aria-checked={active}
                                className={`vt-menu__item ${active ? 'vt-menu__item--active' : ''}`}
                                onClick={() => selectMode(option.mode)}
                            >
                                <span className='vt-menu__item-text'>
                                    <span className='vt-menu__item-label'>{option.label}</span>
                                    <span className='vt-menu__item-hint'>{option.hint}</span>
                                </span>
                                {active && (
                                    <svg className='vt-menu__check' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.5' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                                        <polyline points='20 6 9 17 4 12' />
                                    </svg>
                                )}
                            </button>
                        );
                    })}

                    {canAdjustDisplay && (
                        <>
                            <div className='vt-menu__divider' />
                            <div className='vt-menu__section-head'>
                                <span className='vt-menu__title'>Resolución {currentSize ? `· ${currentSize}` : ''}</span>
                                {sizeOverridden && (
                                    <button
                                        type='button'
                                        className='vt-menu__reset'
                                        disabled={tablet.displayBusy}
                                        onClick={() => tablet.applyDisplaySize('reset')}
                                    >
                                        Restaurar
                                    </button>
                                )}
                            </div>
                            <div className='vt-menu__chips'>
                                {SIZE_PRESETS.map((preset) => (
                                    <button
                                        key={preset}
                                        type='button'
                                        disabled={tablet.displayBusy}
                                        className={`vt-menu__chip ${currentSize === preset ? 'vt-menu__chip--active' : ''}`}
                                        onClick={() => tablet.applyDisplaySize(preset)}
                                    >
                                        {preset.replace('x', '×')}
                                    </button>
                                ))}
                            </div>
                            <form className='vt-menu__custom' onSubmit={submitCustomSize}>
                                <input
                                    type='text'
                                    value={customSize}
                                    onChange={event => setCustomSize(event.target.value)}
                                    placeholder='Ej. 1920x1080'
                                    aria-label='Resolución personalizada (ANCHOxALTO)'
                                    disabled={tablet.displayBusy}
                                    className='vt-menu__input'
                                />
                                <button
                                    type='submit'
                                    disabled={tablet.displayBusy || !customSize.trim()}
                                    className='vt-menu__apply'
                                >
                                    Aplicar
                                </button>
                            </form>

                            <div className='vt-menu__section-head' style={{ marginTop: '4px' }}>
                                <span className='vt-menu__title'>Densidad {currentDensity ? `· ${currentDensity} DPI` : ''}</span>
                                {densityOverridden && (
                                    <button
                                        type='button'
                                        className='vt-menu__reset'
                                        disabled={tablet.displayBusy}
                                        onClick={() => tablet.applyDisplayDensity('reset')}
                                    >
                                        Restaurar
                                    </button>
                                )}
                            </div>
                            <div className='vt-menu__chips'>
                                {DENSITY_PRESETS.map((dpi) => (
                                    <button
                                        key={dpi}
                                        type='button'
                                        disabled={tablet.displayBusy}
                                        className={`vt-menu__chip ${currentDensity === dpi ? 'vt-menu__chip--active' : ''}`}
                                        onClick={() => tablet.applyDisplayDensity(dpi)}
                                    >
                                        {dpi}
                                    </button>
                                ))}
                            </div>

                            {tablet.displayError && (
                                <p role='alert' className='vt-menu__error'>{tablet.displayError}</p>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}


export { TicketModeMenu };
