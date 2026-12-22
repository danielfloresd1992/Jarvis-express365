import { forwardRef, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { imagePointToTablet } from '../../../../libs/inference/tabletInput.js';


/*  EL ESPEJO DE LA TABLET
 *
 *  Pinta o bien el <canvas> en tiempo real de scrcpy (30 FPS, frame.kind === 'stream')
 *  o bien la captura PNG de respaldo/simulador (frame.kind === 'image').
 *
 *  Cuando `controlActive` está encendido, los clics y arrastres sobre la pantalla se traducen a
 *  coordenadas reales de la tablet: en modo scrcpy viajan en tiempo real (down/move/up); en
 *  respaldo, como tap/swipe por ADB.
 */

const SWIPE_THRESHOLD_PX = 12;


export default forwardRef(function TabletMirror({
    frames,
    zoom,
    dragging,
    canMove,
    onMouseDown,
    onLoad,
    controlActive = false,
    streaming = false,
    onPointer = null,
    onTap = null,
    onSwipe = null,
}, ref) {

    // frame = null | { kind: 'stream', canvas } | { kind: 'image', url }
    const frame = useSyncExternalStore(frames.subscribe, frames.read);
    const canvasHostRef = useRef(null);
    const gestureRef = useRef(null);
    const [ripple, setRipple] = useState(null);

    const isStream = frame?.kind === 'stream' && frame.canvas;
    const imageUrl = frame?.kind === 'image' ? frame.url : (typeof frame === 'string' ? frame : null);

    const onLoadRef = useRef(onLoad);
    onLoadRef.current = onLoad;

    const streamCanvas = isStream ? frame.canvas : null;

    // Montar el <canvas> vivo del decodificador WebCodecs UNA sola vez (sin desmontarlo al cambiar zoom o render)
    useEffect(() => {
        const host = canvasHostRef.current;
        if (!host) return;
        host.innerHTML = '';
        if (!streamCanvas) return;

        streamCanvas.style.height = 'auto';
        streamCanvas.style.flex = 'none';
        streamCanvas.style.maxWidth = 'none';
        streamCanvas.style.margin = 'auto';
        streamCanvas.style.display = 'block';
        streamCanvas.draggable = false;
        host.appendChild(streamCanvas);
        onLoadRef.current?.();
    }, [streamCanvas]);

    // Actualizar solo el ancho del <canvas> cuando cambie el zoom
    useEffect(() => {
        if (!streamCanvas) return;
        streamCanvas.style.width = `${zoom}%`;
        onLoadRef.current?.();
    }, [streamCanvas, zoom]);

    const readPoint = (event, mediaElement) => {
        const naturalWidth = mediaElement.naturalWidth || mediaElement.width || 0;
        const naturalHeight = mediaElement.naturalHeight || mediaElement.height || 0;
        return imagePointToTablet({
            clientX: event.clientX,
            clientY: event.clientY,
            rect: mediaElement.getBoundingClientRect(),
            naturalWidth,
            naturalHeight,
        });
    };

    const flashRipple = (clientX, clientY, mediaElement) => {
        const container = mediaElement.closest('.vt-mirror-scroll');
        if (!container) return;
        const box = container.getBoundingClientRect();
        const dotId = Date.now();
        setRipple({
            id: dotId,
            left: clientX - box.left + container.scrollLeft,
            top: clientY - box.top + container.scrollTop,
        });
        setTimeout(() => {
            setRipple(current => (current?.id === dotId ? null : current));
        }, 280);
    };

    const resolveMediaElement = (target) => {
        if (target?.tagName === 'IMG' || target?.tagName === 'CANVAS') return target;
        return target?.querySelector?.('canvas, img') ?? null;
    };

    const handlePointerDown = (event) => {
        if (!controlActive || event.button !== 0) return;
        const media = resolveMediaElement(event.currentTarget);
        if (!media) return;
        const start = readPoint(event, media);
        if (!start) return;
        event.stopPropagation();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        gestureRef.current = { start, startedAt: Date.now(), live: Boolean(streaming && onPointer) };
        if (gestureRef.current.live) {
            flashRipple(event.clientX, event.clientY, media);
            onPointer('down', start.pointX, start.pointY);
        }
    };

    const handlePointerMove = (event) => {
        if (!controlActive || !gestureRef.current?.live) return;
        const media = resolveMediaElement(event.currentTarget);
        if (!media) return;
        const point = readPoint(event, media);
        if (!point) return;
        event.stopPropagation();
        onPointer('move', point.pointX, point.pointY);
    };

    const handlePointerUp = (event) => {
        if (!controlActive || !gestureRef.current) return;
        const { start, startedAt, live } = gestureRef.current;
        gestureRef.current = null;
        const media = resolveMediaElement(event.currentTarget);
        const end = (media && readPoint(event, media)) ?? start;

        event.stopPropagation();

        if (live) {
            onPointer?.('up', end.pointX, end.pointY);
            return;
        }

        if (media) flashRipple(event.clientX, event.clientY, media);
        const distance = Math.hypot(end.pointX - start.pointX, end.pointY - start.pointY);
        if (distance < SWIPE_THRESHOLD_PX) {
            onTap?.(end.pointX, end.pointY);
        }
        else {
            onSwipe?.(start.pointX, start.pointY, end.pointX, end.pointY, Date.now() - startedAt);
        }
    };

    const handlePointerCancel = () => {
        if (gestureRef.current?.live) {
            const { start } = gestureRef.current;
            onPointer?.('up', start.pointX, start.pointY);
        }
        gestureRef.current = null;
    };

    // cursor = «el cursor que toca»: puntero en modo control, mano al arrastrar el zoom.
    let cursor = '';
    if (controlActive) cursor = 'cursor-pointer select-none ring-2 ring-inset ring-jx-verde-barra';
    else if (dragging) cursor = 'cursor-grabbing select-none';
    else if (canMove) cursor = 'cursor-grab';

    return (
        <div
            ref={ref}
            onMouseDown={controlActive ? undefined : onMouseDown}
            className={`vt-mirror-scroll relative w-full flex-1 min-h-0 overflow-auto flex items-center justify-center border-b border-jx-regla2 bg-jx-hundido ${cursor}`}
        >
            {isStream ? (
                <div
                    ref={canvasHostRef}
                    className='w-full h-full flex items-center justify-center'
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerCancel}
                />
            ) : imageUrl ? (
                <img
                    style={{ width: `${zoom}%`, height: 'auto', flex: 'none', maxWidth: 'none', margin: 'auto' }}
                    src={imageUrl}
                    alt='pantalla tablet'
                    draggable={false}
                    onLoad={onLoad}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerCancel}
                />
            ) : (
                <p className='text-[12px] text-jx-tinta3 px-4 text-center'>Conecta la tablet para ver su pantalla</p>
            )}

            {ripple && (
                <span
                    aria-hidden='true'
                    className='vt-tap-ripple'
                    style={{ left: `${ripple.left}px`, top: `${ripple.top}px` }}
                />
            )}
        </div>
    );
});
