/*  CONTROL TÁCTIL DE LA TABLET POR ADB (input tap / input swipe / input keyevent)
 *
 *  Traduce clics y arrastres del ratón sobre la imagen del espejo a coordenadas reales
 *  de la pantalla de la tablet y envía los gestos por la conexión ADB abierta.
 */

export const ANDROID_KEYS = {
    back: 4,
    home: 3,
    recents: 187,
    wake: 224,
};


// imagePointToTablet = «convertir un punto del ratón sobre la imagen en píxeles reales de la tablet»
export function imagePointToTablet({ clientX, clientY, rect, naturalWidth, naturalHeight }) {
    if (!rect || rect.width <= 0 || rect.height <= 0 || naturalWidth <= 0 || naturalHeight <= 0) return null;

    const ratioX = (clientX - rect.left) / rect.width;
    const ratioY = (clientY - rect.top) / rect.height;
    if (ratioX < 0 || ratioX > 1 || ratioY < 0 || ratioY > 1) return null;

    const pointX = Math.max(0, Math.min(naturalWidth - 1, Math.round(ratioX * naturalWidth)));
    const pointY = Math.max(0, Math.min(naturalHeight - 1, Math.round(ratioY * naturalHeight)));
    return { pointX, pointY };
}


// sendTabletTap = «enviar un toque corto en (pointX, pointY)»
export async function sendTabletTap(adb, pointX, pointY) {
    if (!adb || adb.simulado) return false;
    await adb.subprocess.noneProtocol.spawnWait([
        'input', 'tap',
        String(Math.round(pointX)),
        String(Math.round(pointY)),
    ]);
    return true;
}


// sendTabletSwipe = «enviar un arrastre desde (startX, startY) hasta (endX, endY)»
export async function sendTabletSwipe(adb, startX, startY, endX, endY, durationMs = 220) {
    if (!adb || adb.simulado) return false;
    const safeDuration = Math.max(100, Math.min(800, Math.round(durationMs)));
    await adb.subprocess.noneProtocol.spawnWait([
        'input', 'swipe',
        String(Math.round(startX)),
        String(Math.round(startY)),
        String(Math.round(endX)),
        String(Math.round(endY)),
        String(safeDuration),
    ]);
    return true;
}


// sendTabletKey = «enviar una tecla de Android (Atrás, Inicio, Recientes…)»
export async function sendTabletKey(adb, keyCode) {
    if (!adb || adb.simulado) return false;
    await adb.subprocess.noneProtocol.spawnWait([
        'input', 'keyevent',
        String(keyCode),
    ]);
    return true;
}
