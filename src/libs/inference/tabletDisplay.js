/*  CONTROL DE PANTALLA DE LA TABLET POR ADB (wm size / wm density)
 *
 *  Permite consultar y cambiar la resolución lógica y la densidad (DPI) de la tablet
 *  conectada por WebUSB usando los comandos nativos de Android, con límites seguros
 *  para evitar valores inválidos.
 */

export const SIZE_PRESETS = ['1280x800', '1600x1000', '1920x1200', '2560x1600'];
export const DENSITY_PRESETS = [120, 160, 200, 240, 320];

const MIN_WIDTH = 480;
const MAX_WIDTH = 4096;
const MIN_HEIGHT = 320;
const MAX_HEIGHT = 4096;
const MIN_DENSITY = 80;
const MAX_DENSITY = 640;


// runShellText = «ejecutar un comando ADB y devolver su salida como texto»
async function runShellText(adb, command) {
    const output = await adb.subprocess.noneProtocol.spawnWait(command);
    return new TextDecoder().decode(output).trim();
}


// parseWmSize = «leer Physical size / Override size de la salida de 'wm size'»
export function parseWmSize(text) {
    const content = String(text ?? '');
    const physical = content.match(/Physical size:\s*(\d+x\d+)/i)?.[1] ?? '';
    const override = content.match(/Override size:\s*(\d+x\d+)/i)?.[1] ?? '';
    return {
        physical,
        override,
        current: override || physical,
    };
}


// parseWmDensity = «leer Physical density / Override density de la salida de 'wm density'»
export function parseWmDensity(text) {
    const content = String(text ?? '');
    const physicalMatch = content.match(/Physical density:\s*(\d+)/i)?.[1];
    const overrideMatch = content.match(/Override density:\s*(\d+)/i)?.[1];
    const physical = physicalMatch ? Number(physicalMatch) : null;
    const override = overrideMatch ? Number(overrideMatch) : null;
    return {
        physical,
        override,
        current: override ?? physical,
    };
}


// normalizeSizeInput = «validar una resolución 'ANCHOxALTO' dentro de límites seguros», o null
export function normalizeSizeInput(rawSize) {
    const match = String(rawSize ?? '').trim().toLowerCase().match(/^(\d{3,4})\s*[x×]\s*(\d{3,4})$/);
    if (!match) return null;
    const width = Number(match[1]);
    const height = Number(match[2]);
    if (width < MIN_WIDTH || width > MAX_WIDTH || height < MIN_HEIGHT || height > MAX_HEIGHT) return null;
    return `${width}x${height}`;
}


// normalizeDensityInput = «validar un DPI entero entre 80 y 640», o null
export function normalizeDensityInput(rawDensity) {
    const parsed = Number(String(rawDensity ?? '').trim());
    if (!Number.isInteger(parsed) || parsed < MIN_DENSITY || parsed > MAX_DENSITY) return null;
    return parsed;
}


// readTabletDisplay = «consultar resolución y densidad actuales de la tablet»
export async function readTabletDisplay(adb) {
    const sizeText = await runShellText(adb, ['wm', 'size']);
    const densityText = await runShellText(adb, ['wm', 'density']);
    return {
        size: parseWmSize(sizeText),
        density: parseWmDensity(densityText),
    };
}


// setTabletSize = «cambiar o restaurar la resolución lógica de la tablet»
export async function setTabletSize(adb, size) {
    if (size === 'reset') {
        await runShellText(adb, ['wm', 'size', 'reset']);
        return readTabletDisplay(adb);
    }

    const normalized = normalizeSizeInput(size);
    if (!normalized) {
        throw new Error(`Resolución no válida: usa ANCHOxALTO entre ${MIN_WIDTH}x${MIN_HEIGHT} y ${MAX_WIDTH}x${MAX_HEIGHT}`);
    }

    await runShellText(adb, ['wm', 'size', normalized]);
    return readTabletDisplay(adb);
}


// setTabletDensity = «cambiar o restaurar la densidad (DPI) de la tablet»
export async function setTabletDensity(adb, density) {
    if (density === 'reset') {
        await runShellText(adb, ['wm', 'density', 'reset']);
        return readTabletDisplay(adb);
    }

    const normalized = normalizeDensityInput(density);
    if (normalized === null) {
        throw new Error(`Densidad no válida: usa un valor entre ${MIN_DENSITY} y ${MAX_DENSITY} DPI`);
    }

    await runShellText(adb, ['wm', 'density', String(normalized)]);
    return readTabletDisplay(adb);
}
