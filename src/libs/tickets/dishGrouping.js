/*  AGRUPACIÓN DE PLATOS POR CATEGORÍA EN FORMULARIOS DE DEMORAS
 *
 *  Regla compartida con reportes365:
 *    - Solo aplica a platos con `dish.newProcess === true`.
 *    - Cuando `documentConfig?.groupProcessesByCategory !== false` (por defecto `true`),
 *      el selector y los textos de alerta sustituyen `dish.nameDishe` por la etiqueta de su
 *      categoría (`Entrada`, `Platos fuertes`, `Bebidas`, `Postres y dulces`).
 *    - Cuando `documentConfig?.groupProcessesByCategory === false` o `dish.newProcess !== true`,
 *      se mantiene el `dish.nameDishe` individual exactamente como antes.
 */

export const DISH_CATEGORY_LABELS = {
    appetizers: 'Entrada',
    food: 'Plato fuerte',
    drinks: 'Bebida',
    desserts_and_sweets: 'Postre',
};

export const categoryLabelOf = (category) => DISH_CATEGORY_LABELS[category] ?? null;

export const isGroupByCategoryEnabled = (documentConfig) => documentConfig?.groupProcessesByCategory !== false;

export const shouldGroupDish = (dish, documentConfig) => Boolean(
    isGroupByCategoryEnabled(documentConfig)
    && dish?.newProcess === true
    && categoryLabelOf(dish?.category),
);

/** Etiqueta a mostrar / enviar para un plato concreto en el formulario y mensaje de alerta. */
export const displayDishLabel = (dish, documentConfig) => (
    shouldGroupDish(dish, documentConfig)
        ? categoryLabelOf(dish.category)
        : (dish?.nameDishe ?? '')
);

/**
 * Construye la lista de opciones para los selectores de platos de Demoras:
 * los platos con `newProcess: true` se agrupan por categoría si `groupProcessesByCategory !== false`;
 * el resto se conserva individualmente sin alterar locales antiguos.
 */
export function groupDishesForForm(dishes, documentConfig) {
    if (!Array.isArray(dishes)) return [];
    const grouped = new Map();

    for (const dish of dishes) {
        if (!dish || typeof dish !== 'object') continue;
        if (shouldGroupDish(dish, documentConfig)) {
            const label = categoryLabelOf(dish.category);
            if (!grouped.has(label)) {
                grouped.set(label, {
                    ...dish,
                    _id: `category:${dish.category}`,
                    nameDishe: label,
                    isGrouped: true,
                });
            }
        }
        else {
            const uniqueKey = dish._id ? `dish:${dish._id}` : `name:${dish.nameDishe}`;
            if (!grouped.has(uniqueKey)) {
                grouped.set(uniqueKey, dish);
            }
        }
    }

    return [...grouped.values()];
}
