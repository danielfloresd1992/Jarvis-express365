/*  EL DESLIZADOR DE LA ALTURA DE LAS FILAS (en la barra de herramientas de Mesas, entre los filtros y «Ordenar»)
 *
 *  Un icono de filas que se aprietan, el deslizador y el porcentaje: un clic en el porcentaje vuelve al 100 %.
 *  Solo pinta: el valor y sus límites viven en hook/useRowScale.jsx. Su aspecto, 'register-row-scale' en registers.css.
 *
 *  @param {number}   value     la altura de las filas, en porcentaje (100 = la de siempre)
 *  @param {number}   min       lo más que encogen
 *  @param {number}   max       el alto de siempre
 *  @param {number}   step      cuánto cambia en cada paso
 *  @param {function} onChange  recibe el valor nuevo del deslizador
 *  @param {function} onReset   volver al 100 %
 */
export default function RowScaleSlider({ value, min, max, step, onChange, onReset }) {

    // full = «las filas tienen el alto de siempre»
    const full = value >= max;

    return (
        <div className='register-row-scale' role='group' aria-label='Altura de las filas'>
            {/*  Dos rayas, arriba y abajo, con flechas que las acercan: filas más bajas  */}
            <svg className='register-row-scale__icon' width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                <path d='M4 3h16M4 21h16' />
                <path d='M12 6v4M9.5 8 12 10.5 14.5 8' />
                <path d='M12 18v-4M9.5 16 12 13.5 14.5 16' />
            </svg>
            <input
                type='range'
                className='register-row-scale__range'
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={event => onChange(event.target.value)}
                aria-label='Altura de las filas'
                aria-valuetext={`${value} %`}
                title='Altura de las filas: arrastra a la izquierda para hacerlas más bajas'
                style={{ '--row-scale-fill': `${((value - min) / (max - min)) * 100}%` }}
            />
            <button
                type='button'
                className='register-row-scale__value'
                onClick={onReset}
                disabled={full}
                title={full ? 'Las filas tienen su alto de siempre' : 'Volver al 100 %'}
            >
                {value} %
            </button>
        </div>
    );
}
