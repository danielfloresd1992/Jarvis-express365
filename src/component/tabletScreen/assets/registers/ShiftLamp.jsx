/*  EL TURNO DE AHORA: UN BOMBILLO (pedido del usuario, 2026-12-05)
 *
 *  En la barra del register, junto a las pestañas. Ya no se pulsa: el turno de cada rotación lo decide el
 *  SERVIDOR por su hora de Ocupa y el horario del local (libs/tickets/rotationShift.js, y en la API
 *  rotation/rotationShift.lib.js). Este bombillo solo SEÑALA en qué turno estamos ahora: encendido, en ámbar,
 *  con el sol, es diurno; apagado, en tinta, con la luna, es nocturno. Al lado, el nombre del turno, para no
 *  tener que adivinarlo por el color.
 *
 *  Al pasar el ratón dice a qué hora empieza hoy el nocturno ('changeAt', el cambio de turno del horario) y que
 *  cada rotación toma el suyo por su Ocupa. Para los lectores de pantalla es un 'status': lo anuncian cuando
 *  cambia. Su aspecto, en las clases 'register-lamp…' de registers.css.
 */


// Sun = «el sol»: el turno de día. También lo usa la fila de «Agregar rotación» (RegisterSavedNew).
export const Sun = ({ className }) => (
    <svg className={className} width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        <circle cx='12' cy='12' r='4' />
        <path d='M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41' />
    </svg>
);

// Moon = «la luna»: el turno de noche. También lo usa la fila de «Agregar rotación» (RegisterSavedNew).
export const Moon = ({ className }) => (
    <svg className={className} width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        <path d='M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z' />
    </svg>
);


/*  @param {string}  shift     el turno de ahora: 'day' | 'night' (shiftAt, de la sesión)
 *  @param {string}  changeAt  a qué hora del local empieza hoy el nocturno, 'HH:MM' (shiftChangeOn)
 */
export default function ShiftLamp({ shift, changeAt }) {

    // night = «es de noche»
    const night = shift === 'night';

    // name = «el turno de ahora»
    const name = night ? 'Nocturno' : 'Diurno';

    // why = «lo que se lee al pasar el ratón»
    const why = `Turno ${name.toLowerCase()}. Hoy el nocturno empieza a las ${changeAt}, según el horario del local. Cada rotación toma su turno por su hora de Ocupa, y el que manda es el servidor.`;

    return (
        <span
            role='status'
            aria-label={`Turno ${name.toLowerCase()}`}
            title={why}
            className={`register-lamp ${night ? 'register-lamp--night' : 'register-lamp--day'}`}
        >
            <span className='register-lamp__bulb' aria-hidden='true'>
                {night ? <Moon className='register-lamp__icon' /> : <Sun className='register-lamp__icon' />}
            </span>
            <span className='register-lamp__label'>{name}</span>
        </span>
    );
}
