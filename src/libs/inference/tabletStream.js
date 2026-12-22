import { AdbScrcpyClient, AdbScrcpyOptions3_3_3 } from '@yume-chan/adb-scrcpy';
import {
    AndroidKeyEventAction,
    AndroidMotionEventAction,
    DefaultServerPath,
} from '@yume-chan/scrcpy';
import {
    BitmapVideoFrameRenderer,
    WebCodecsVideoDecoder,
} from '@yume-chan/scrcpy-decoder-webcodecs';
import { ReadableStream, WritableStream } from '@yume-chan/stream-extra';


/*  ESPEJO EN TIEMPO REAL DE LA TABLET CON SCRCPY + WEBCODECS (30 FPS)
 *
 *  Sube el servidor oficial `public/scrcpy-server` (v3.3.3) a la tablet por WebUSB,
 *  recibe vídeo H.264 por hardware en un <canvas> y canaliza clics, arrastres y teclas
 *  por el socket de control de scrcpy (< 10 ms).
 *
 *  Si el navegador o la tablet no soportan WebCodecs/scrcpy, el llamador vuelve
 *  automáticamente a `screencap -p` sin romper nada.
 */

const SERVER_URL = '/scrcpy-server';
const FINGER_POINTER_ID = BigInt(-2);

let cachedServerBytes = null;


// loadServerBytes = «descargar public/scrcpy-server una sola vez por sesión»
async function loadServerBytes() {
    if (cachedServerBytes) return cachedServerBytes;
    const response = await fetch(SERVER_URL);
    if (!response.ok) throw new Error(`No se pudo cargar scrcpy-server (${response.status})`);
    cachedServerBytes = new Uint8Array(await response.arrayBuffer());
    return cachedServerBytes;
}


// formatClock = «formatear una fecha local como 'HH:MM:SS'»
export function formatClock(date) {
    const pad = (number) => String(number).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}


// parseClockSeconds = «'HH:MM:SS' en segundos desde medianoche», o null
function parseClockSeconds(clockText) {
    const match = String(clockText ?? '').match(/^(\d{1,2}):(\d{2}):(\d{2})$/);
    if (!match) return null;
    return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}


// computeClockOffsetMs = «diferencia (tablet − PC) en milisegundos, ajustada alrededor de medianoche»
export function computeClockOffsetMs(tabletClockText, now = new Date()) {
    const tabletSeconds = parseClockSeconds(tabletClockText);
    if (tabletSeconds === null) return 0;
    const pcSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    let deltaSeconds = tabletSeconds - pcSeconds;
    if (deltaSeconds > 43200) deltaSeconds -= 86400;
    if (deltaSeconds < -43200) deltaSeconds += 86400;
    return deltaSeconds * 1000;
}


// startTabletStream = «arrancar el streaming H.264 + control táctil de scrcpy sobre ADB»
// Devuelve { canvas, getSize, snapshot, injectPointer, injectKey, stop } o lanza si falla.
export async function startTabletStream(adb, { onExit = null, onResize = null } = {}) {
    if (!WebCodecsVideoDecoder.isSupported) {
        throw new Error('Este navegador no soporta WebCodecs (VideoDecoder)');
    }

    const serverBytes = await loadServerBytes();
    const uploadStream = new ReadableStream({
        start(controller) {
            controller.enqueue(serverBytes);
            controller.close();
        },
    });

    await AdbScrcpyClient.pushServer(adb, uploadStream, DefaultServerPath);

    const options = new AdbScrcpyOptions3_3_3({
        video: true,
        audio: false,
        control: true,
        videoCodec: 'h264',
        maxFps: 30,
        videoBitRate: 4_000_000,
        stayAwake: true,
        tunnelForward: true,
    });

    const client = await AdbScrcpyClient.start(adb, DefaultServerPath, options);

    // Drenar stdout del servidor para que el canal ADB nunca se bloquee
    client.output.pipeTo(new WritableStream({ write() {} })).catch(() => {});

    const videoStream = await client.videoStream;
    if (!videoStream) {
        await client.close().catch(() => {});
        throw new Error('scrcpy no entregó canal de vídeo');
    }

    const renderer = new BitmapVideoFrameRenderer();
    const decoder = new WebCodecsVideoDecoder({
        codec: videoStream.metadata.codec,
        renderer,
    });

    const unsubscribeSize = decoder.sizeChanged(() => {
        onResize?.({ width: decoder.width, height: decoder.height });
    });

    let stopped = false;

    videoStream.stream.pipeTo(decoder.writable).catch(() => {}).finally(() => {
        if (!stopped) onExit?.();
    });

    client.exited.catch(() => {}).finally(() => {
        if (!stopped) onExit?.();
    });

    const getSize = () => ({
        width: decoder.width || videoStream.width || renderer.canvas.width || 0,
        height: decoder.height || videoStream.height || renderer.canvas.height || 0,
    });

    const snapshot = async () => {
        if (stopped) return null;
        const blob = await decoder.snapshot();
        if (!blob) return null;
        const png = new Uint8Array(await blob.arrayBuffer());
        return { png, blob };
    };

    const injectPointer = async (action, pointX, pointY) => {
        const controller = client.controller;
        const size = getSize();
        if (stopped || !controller || size.width <= 0 || size.height <= 0) return false;

        const motionAction = action === 'down'
            ? AndroidMotionEventAction.Down
            : action === 'move'
                ? AndroidMotionEventAction.Move
                : AndroidMotionEventAction.Up;

        const isUp = action === 'up';
        await controller.injectTouch({
            action: motionAction,
            pointerId: FINGER_POINTER_ID,
            pointerX: Math.max(0, Math.min(size.width - 1, Math.round(pointX))),
            pointerY: Math.max(0, Math.min(size.height - 1, Math.round(pointY))),
            videoWidth: size.width,
            videoHeight: size.height,
            pressure: isUp ? 0 : 1,
            actionButton: 0,
            buttons: isUp ? 0 : 1,
        });
        return true;
    };

    const injectKey = async (keyCode) => {
        const controller = client.controller;
        if (stopped || !controller) return false;
        await controller.injectKeyCode({
            action: AndroidKeyEventAction.Down,
            keyCode,
            repeat: 0,
            metaState: 0,
        });
        await controller.injectKeyCode({
            action: AndroidKeyEventAction.Up,
            keyCode,
            repeat: 0,
            metaState: 0,
        });
        return true;
    };

    const stop = async () => {
        if (stopped) return;
        stopped = true;
        unsubscribeSize();
        try { decoder.dispose(); }
        catch { /* cierre limpio */ }
        try { await client.close(); }
        catch { /* cierre limpio */ }
    };

    return {
        canvas: renderer.canvas,
        getSize,
        snapshot,
        injectPointer,
        injectKey,
        stop,
    };
}
