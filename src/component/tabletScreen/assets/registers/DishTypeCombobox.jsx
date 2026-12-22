import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Fuse from 'fuse.js';


/*  BUSCADOR DE TIPO DE PLATO (combobox con Fuse.js)
 *
 *  Sustituye al <select> nativo en las filas de procesos (Mesas y Registros): con cartas de
 *  decenas de platos, un desplegable largo obligaba a desplazarse a mano. Aquí el operador
 *  teclea parte del nombre —incluso sin tildes o con alguna errata— y Fuse.js ordena arriba
 *  las opciones más probables; se elige con ↑ / ↓ y Enter (o clic), y Escape cancela.
 *
 *  La lista va montada en document.body (createPortal) con posición 'fixed' para que nunca
 *  quede recortada por el overflow de la tabla ni de las tarjetas de procesos.
 */


// normalizeText = «sin tildes ni mayúsculas», para que 'entrana' encuentre 'ENTRAÑA' y 'tequenos' encuentre 'TEQUEÑOS MARIA'
const normalizeText = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// FUSE_OPTIONS = «tolerante con erratas y sin importar en qué parte del nombre aparezca lo escrito»
const FUSE_OPTIONS = {
    keys: ['normalized'],
    threshold: 0.45,
    ignoreLocation: true,
    includeScore: true,
};

// EMPTY_OPTION = «la opción de dejar la celda vacía», igual que el '-' del select anterior
const EMPTY_OPTION = { value: '', label: '— Sin plato —', isEmpty: true };

// formatLimitMMSS = «'00:08:00' → '08:00'; '01:05:30' → '65:30'». '' si no viene tiempo válido.
const formatLimitMMSS = (clock) => {
    const text = String(clock ?? '').trim();
    if (!text) return '';
    const parts = text.split(':').map(Number);
    if (parts.some(numberPart => Number.isNaN(numberPart))) return '';
    if (parts.length === 3) {
        const totalMinutes = parts[0] * 60 + parts[1];
        return `${String(totalMinutes).padStart(2, '0')}:${String(parts[2]).padStart(2, '0')}`;
    }
    if (parts.length === 2) {
        return `${String(parts[0]).padStart(2, '0')}:${String(parts[1]).padStart(2, '0')}`;
    }
    return '';
};


/*  @param {string}   value         el plato actual ('' si está vacío)
 *  @param {Array}    options       la lista de nombres de platos disponibles (ya con optionsWith)
 *  @param {function} onChange      recibe el nombre elegido (o '' si se limpia)
 *  @param {boolean}  disabled      true cuando solo se mira o mientras guarda
 *  @param {string}   className     clase adicional para el input (p. ej. 'register-saved-input' en Registros)
 *  @param {boolean}  dataGridCell  si participa en la navegación por celdas de RegisterTable
 *  @param {string}   dataRow       valor de data-row para la parrilla
 *  @param {string}   dataCol       valor de data-col para la parrilla
 *  @param {string}   ariaLabel     etiqueta accesible del campo
 */
export default function DishTypeCombobox({
    value = '',
    options = [],
    limitOf,
    onChange,
    disabled = false,
    className = '',
    dataGridCell = false,
    dataRow,
    dataCol,
    ariaLabel = 'Tipo de plato',
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState(value);
    const [hasTyped, setHasTyped] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [menuRect, setMenuRect] = useState(null);

    const wrapRef = useRef(null);
    const inputRef = useRef(null);
    const listRef = useRef(null);

    // Sincronizar el texto mostrado cuando cambia el valor externo (p. ej. lectura de la IA o deshacer)
    useEffect(() => {
        if (!open) {
            setQuery(value);
            setHasTyped(false);
        }
    }, [value, open]);

    // Índice de Fuse.js: se construye solo cuando cambian las opciones del local
    const indexedOptions = useMemo(
        () => options.map(label => ({ label, normalized: normalizeText(label) })),
        [options],
    );

    const fuse = useMemo(
        () => new Fuse(indexedOptions, FUSE_OPTIONS),
        [indexedOptions],
    );

    // Lista visible: si aún no escribió (acaba de abrir), muestra todas + opción vacía; si escribió, filtra con Fuse.js
    const items = useMemo(() => {
        const trimmed = query.trim();
        if (!hasTyped || trimmed === '') {
            return [EMPTY_OPTION, ...options.map(label => ({ value: label, label, isEmpty: false }))];
        }
        const matches = fuse.search(normalizeText(trimmed));
        return matches.map(match => ({ value: match.item.label, label: match.item.label, isEmpty: false }));
    }, [query, hasTyped, options, fuse]);

    // Recalcular posición del menú flotante al abrir, al cambiar el tamaño de ventana o al hacer scroll en la tabla
    const updatePosition = () => {
        const anchor = wrapRef.current;
        if (!anchor) return;
        const rect = anchor.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const spaceBelow = viewportHeight - rect.bottom - 8;
        const spaceAbove = rect.top - 8;
        const maxHeight = 240;
        const openUpward = spaceBelow < 160 && spaceAbove > spaceBelow;
        const availableHeight = Math.max(110, Math.min(maxHeight, openUpward ? spaceAbove : spaceBelow));
        const width = Math.max(rect.width, 240);
        const left = Math.min(rect.left, Math.max(8, window.innerWidth - width - 8));

        setMenuRect({
            left,
            width,
            maxHeight: availableHeight,
            top: openUpward ? undefined : rect.bottom + 2,
            bottom: openUpward ? viewportHeight - rect.top + 2 : undefined,
        });
    };

    useLayoutEffect(() => {
        if (!open) return undefined;
        updatePosition();
        const handleReposition = () => updatePosition();
        window.addEventListener('resize', handleReposition);
        window.addEventListener('scroll', handleReposition, true);
        return () => {
            window.removeEventListener('resize', handleReposition);
            window.removeEventListener('scroll', handleReposition, true);
        };
    }, [open]);

    // Mantener la opción activa visible dentro del scroll de la lista
    useEffect(() => {
        if (!open) return;
        const activeNode = listRef.current?.querySelector(`[data-option-index='${activeIndex}']`);
        activeNode?.scrollIntoView?.({ block: 'nearest' });
    }, [open, activeIndex, items.length]);

    // Al cambiar la lista filtrada, ajustar el índice activo
    useEffect(() => {
        if (!open) return;
        if (!hasTyped) {
            const currentPos = items.findIndex(option => option.value === value);
            setActiveIndex(currentPos >= 0 ? currentPos : 0);
        }
        else {
            setActiveIndex(0);
        }
    }, [open, hasTyped, query, value, items]);

    const closeMenu = () => {
        setOpen(false);
        setQuery(value);
        setHasTyped(false);
    };

    const commitOption = (nextValue) => {
        setOpen(false);
        setQuery(nextValue);
        setHasTyped(false);
        if (nextValue !== value) onChange?.(nextValue);
    };

    const openMenu = () => {
        if (disabled) return;
        setOpen(true);
        setQuery(value);
        setHasTyped(false);
    };

    const handleFocus = (event) => {
        if (disabled) return;
        openMenu();
        event.target.select();
    };

    const handleChange = (event) => {
        if (disabled) return;
        setQuery(event.target.value);
        setHasTyped(true);
        if (!open) setOpen(true);
    };

    const handleKeyDown = (event) => {
        if (disabled) return;

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            event.stopPropagation();
            if (!open) {
                openMenu();
                return;
            }
            if (items.length > 0) {
                setActiveIndex(current => (current + 1) % items.length);
            }
            return;
        }

        if (event.key === 'ArrowUp') {
            if (!open) return;
            event.preventDefault();
            event.stopPropagation();
            if (items.length > 0) {
                setActiveIndex(current => (current - 1 + items.length) % items.length);
            }
            return;
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            if (!open) {
                openMenu();
                return;
            }
            if (hasTyped && query.trim() === '') {
                commitOption('');
                return;
            }
            const chosen = items[activeIndex] ?? items[0];
            if (chosen) {
                commitOption(chosen.value);
            }
            else {
                closeMenu();
            }
            return;
        }

        if (event.key === 'Escape') {
            if (!open) return;
            event.preventDefault();
            event.stopPropagation();
            closeMenu();
            return;
        }

        if (event.key === 'Tab') {
            if (open) closeMenu();
            return;
        }

        // Mientras el operador edita el texto del buscador, ← y → mueven el cursor y no la celda
        if (open && hasTyped && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
            event.stopPropagation();
        }
    };

    const handleBlur = (event) => {
        const nextFocus = event.relatedTarget;
        if (nextFocus && (wrapRef.current?.contains(nextFocus) || listRef.current?.contains(nextFocus))) {
            return;
        }
        closeMenu();
    };

    const toggleFromChevron = (event) => {
        event.preventDefault();
        if (disabled) return;
        if (open) {
            closeMenu();
        }
        else {
            inputRef.current?.focus();
            openMenu();
        }
    };

    return (
        <div ref={wrapRef} className='dish-combobox'>
            <input
                ref={inputRef}
                type='text'
                role='combobox'
                aria-expanded={open}
                aria-autocomplete='list'
                aria-label={ariaLabel}
                autoComplete='off'
                spellCheck={false}
                className={`dish-combobox__input ${className}`.trim()}
                data-grid-cell={dataGridCell ? 'true' : undefined}
                data-row={dataRow}
                data-col={dataCol}
                value={open ? query : value}
                placeholder='-'
                disabled={disabled}
                title={value || undefined}
                onFocus={handleFocus}
                onClick={() => { if (!open && !disabled) openMenu(); }}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
            />

            {!disabled && (
                <button
                    type='button'
                    tabIndex={-1}
                    className='dish-combobox__chevron'
                    onMouseDown={toggleFromChevron}
                    aria-label='Mostrar lista de platos'
                >
                    <svg width='10' height='10' viewBox='0 0 12 12' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                        <path d='M3 4.5L6 7.5L9 4.5' />
                    </svg>
                </button>
            )}

            {open && menuRect && createPortal(
                <div
                    ref={listRef}
                    role='listbox'
                    aria-label={ariaLabel}
                    className='dish-combobox__menu'
                    style={{
                        left: `${menuRect.left}px`,
                        width: `${menuRect.width}px`,
                        maxHeight: `${menuRect.maxHeight}px`,
                        top: menuRect.top !== undefined ? `${menuRect.top}px` : undefined,
                        bottom: menuRect.bottom !== undefined ? `${menuRect.bottom}px` : undefined,
                    }}
                >
                    {items.length > 0 ? (
                        items.map((option, optionIndex) => {
                            const isActive = optionIndex === activeIndex;
                            const isSelected = option.value === value && !option.isEmpty;
                            const timeLabel = !option.isEmpty && limitOf ? formatLimitMMSS(limitOf(option.value)) : '';
                            return (
                                <div
                                    key={option.isEmpty ? '__empty__' : option.value}
                                    role='option'
                                    aria-selected={isSelected}
                                    data-option-index={optionIndex}
                                    className={`dish-combobox__option${isActive ? ' dish-combobox__option--active' : ''}${isSelected ? ' dish-combobox__option--selected' : ''}${option.isEmpty ? ' dish-combobox__option--empty' : ''}`}
                                    onMouseEnter={() => setActiveIndex(optionIndex)}
                                    onMouseDown={(event) => {
                                        event.preventDefault();
                                        commitOption(option.value);
                                    }}
                                >
                                    <span className='dish-combobox__option-label'>{option.label}</span>
                                    {(timeLabel || isSelected) && (
                                        <span className='dish-combobox__option-meta'>
                                            {timeLabel && <span className='dish-combobox__time'>{timeLabel}</span>}
                                            {isSelected && <span className='dish-combobox__check' aria-hidden='true'>✓</span>}
                                        </span>
                                    )}
                                </div>
                            );
                        })
                    ) : (
                        <div className='dish-combobox__empty'>Sin coincidencias para «{query.trim()}»</div>
                    )}
                </div>,
                document.body,
            )}
        </div>
    );
}
