import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { AddonSelect } from '../inputs/AddonField.jsx';
import { displayDishLabel, groupDishesForForm } from '../../libs/tickets/dishGrouping.js';


/*  EL PLATO DE LOS FORMULARIOS DE DEMORAS: [ Plato | plato fuerte ▾ ] (propuesta «C · Línea de tiempo»)
 *
 *  Los platos de la carta del local (Local.dishes). Si `documentConfig.groupProcessesByCategory` está activo
 *  (por defecto true) y los platos tienen `newProcess: true`, se agrupan por categoría (`Entrada`,
 *  `Platos fuertes`, `Bebidas`, `Postres y dulces`). Si el local no tiene carta, devuelve un objeto con solo
 *  su nombre, como antes.
 *
 *  @param {Array}    dishes         la carta del local
 *  @param {function} onChangeEvent  recibe el plato (o categoría agrupada) elegido
 *  @param {object}   value          el plato elegido, o null
 */
export default function DishInputSelet({ dishes, onChangeEvent, value }) {

    const documentConfig = useSelector(state => state.documentConfig);
    const menu = useMemo(() => groupDishesForForm(dishes, documentConfig), [dishes, documentConfig]);
    const selectedLabel = displayDishLabel(value, documentConfig);

    return (
        <AddonSelect
            id='ff-plato'
            label='Plato'
            value={selectedLabel}
            required
            onChange={name => {
                if (menu.length > 0) onChangeEvent(menu.find(dish => dish.nameDishe === name));
                else onChangeEvent({ nameDishe: name });
            }}
        >
            <option value='' disabled>Elige el plato</option>
            {menu.map(dish => <option key={dish._id ?? dish.nameDishe} value={dish.nameDishe}>{dish.nameDishe}</option>)}
        </AddonSelect>
    );
}
