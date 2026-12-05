/*  EL TURNO DE UNA ROTACIÓN, EN SU HORA DE OCUPA (propuesta «C», elegida por el usuario, 2026-12-05)
 *
 *  Un sol o una luna pequeños, pegados a la izquierda de la hora de Ocupa: es de ella de donde sale el turno
 *  (libs/tickets/rotationShift.js; lo fija el servidor con el horario del local). Discreto a propósito: en tinta
 *  suave, del tamaño de la letra, sin fondo. Si cambia la Ocupa, cambia el símbolo en la misma celda.
 *
 *  Va DENTRO de la celda de Ocupa pero fuera de su texto (WrapperText es de toda la rejilla y no se toca): flota a
 *  la izquierda de la hora centrada, a la distancia que mide la hora en la letra monoespaciada —'HH:MM:SS' son 8
 *  caracteres—, así que queda pegado a ella con cualquier tamaño de fila. Mientras se corrige la hora a mano (la
 *  celda tiene un campo abierto) se esconde. Sin hora, o sin turno, no sale. Su aspecto, en 'register-shift-mark'
 *  de registers.css.
 *
 *  LOS TOQUES DE GERENTE llevan el mismo, por SU hora (pedido del usuario, 2026-12-05: «al igual que la rotación»).
 *  Su columna de hora es demasiado estrecha para que flote dentro: va 'inline', al final de la celda de su izquierda
 *  (el orden del toque), y queda pegado a la hora igual (RegisterTouchTable).
 */

import { SHIFTS } from '../../../../libs/tickets/tableRecords.js';
import { Sun, Moon } from './ShiftLamp.jsx';


/*  @param {string}  shift   el turno: 'day' | 'night' (cualquier otra cosa: no se pinta)
 *  @param {string}  time    su hora —la de Ocupa, o la del toque—, tal como se ve en la celda
 *  @param {boolean} inline  opcional. En su sitio, sin flotar: para ponerlo al final de la celda de al lado (los toques)
 *  @param {string}  of      opcional. De qué es, para el aviso: 'rotación' (por defecto) o 'toque'
 */
export default function ShiftMark({ shift, time, inline = false, of = 'rotación' }) {

    // shown = «hay algo que señalar»: una hora puesta y un turno de verdad
    const shown = SHIFTS.includes(shift) && String(time ?? '').trim() !== '';
    if (!shown) return null;

    // night = «es nocturna»
    const night = shift === 'night';

    // halfOfTime = «media hora escrita», en caracteres: de ahí se aparta el símbolo para quedar pegado a su izquierda
    const halfOfTime = String(time).length / 2;

    // why = «lo que se lee al pasar el ratón»
    const touch = of === 'toque';
    const why = touch
        ? `${night ? 'Nocturno' : 'Diurno'}: la hora del toque es ${night ? 'de la del cambio de turno en adelante' : 'de antes del cambio de turno'}, según el horario del local. Lo fija el servidor.`
        : `${night ? 'Nocturna' : 'Diurna'}: su Ocupa es ${night ? 'de la hora del cambio de turno en adelante' : 'de antes del cambio de turno'}, según el horario del local. La fija el servidor.`;

    return (
        <span
            role='img'
            aria-label={night ? 'Turno nocturno' : 'Turno diurno'}
            title={why}
            className={`register-shift-mark ${night ? 'register-shift-mark--night' : 'register-shift-mark--day'} ${inline ? 'register-shift-mark--inline' : ''}`}
            style={inline ? undefined : { right: `calc(50% + ${halfOfTime}ch + 0.4em)` }}
        >
            {night ? <Moon /> : <Sun />}
        </span>
    );
}
