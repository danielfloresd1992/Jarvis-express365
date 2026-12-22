import { isMobile, isTablet } from 'react-device-detect';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { memo, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { desconnectIo } from '../../store/slices/socketio';
import { useSaveNoveltie } from '../../hook/useSaveNoveltie';
import { setUser } from '../../store/slices/user.js';
import axiosInstance from '../../libs/fetch_data/instanceAxios.js';
import URL from '../../libs/fetch_data/api_conexion.js';
import TabletDock from '../TabletDock/TabletDock.jsx';



const SIDEBAR_PIN_KEY = 'sidebar:fijo';

function readSavedSidebarPin() {
    try { return localStorage.getItem(SIDEBAR_PIN_KEY) === '1'; }
    catch { return false; }
}

function AsideBar({ clearLocal, selectNovelty, openBoleanSidebar, onToggleSidebar }) {

    const [pinned, setPinned] = useState(readSavedSidebarPin);

    useEffect(() => {
        const active = pinned && !isMobile;
        document.documentElement.classList.toggle('sidebar-pinned', active);
        try { localStorage.setItem(SIDEBAR_PIN_KEY, pinned ? '1' : '0'); }
        catch { /* sin almacenamiento, vale para esta sesión */ }
        return () => document.documentElement.classList.remove('sidebar-pinned');
    }, [pinned]);

    const togglePin = () => setPinned(current => !current);

    const establishment = useSelector(state => state.establishment);
    let isLocalVisivility = establishment ? true : false;
    const userSelet = useSelector(state => state.user);
    const { deleteListNoveltie } = useSaveNoveltie();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const MODE_REGISTER = establishment?.processRegister || false;



    const closeSesscion = () => {
        axiosInstance.get(`${URL}/auth/logout`)
            .then(response => {
                if (response.status === 200) {
                    dispatch(setUser(null));
                    if (window.location.hostname !== 'localhost') {
                        dispatch(desconnectIo());
                    }
                    sessionStorage.removeItem('session');
                    localStorage.removeItem('local_appExpress');
                    deleteListNoveltie();
                    navigate('/');
                }
            })
            .catch(err => {
                console.log(err);
            });
    };



    const menuItems = [
        { id: 'imagen-1', label: 'Novedades', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z', hideOnTablet: true },
        { id: 'imagen-3', label: 'Demoras', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', hideOnTablet: true },
        { id: 'imagen-2', label: 'Producción', icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10', hideOnMobile: true, hideOnTablet: true },
        { id: 'imagen-pizza', label: 'Estándares de calidad', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', hideOnMobile: true, hideOnTablet: true },
    ];

    const tabletItems = [
        { id: 'delayTabletForTablet', label: 'Demora en preparación' },
        { id: 'loadImage', label: 'Subir imagen a mi Jarvis' },
    ];

    // configItems = «las opciones de configuración»
    // Fuera de la rama de la tablet y fuera del 'if' del local: la dirección de la IA se
    // tiene que poder arreglar aunque todavía no se haya entrado a ningún establecimiento.
    const configItems = [
        { id: 'config-ia', label: 'Servidor de IA', icon: 'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-3-4h.01M17 16h.01' },
    ];


    return (
        <>
            {/* Overlay for mobile 'sidebar--open' */}
            {openBoleanSidebar && !pinned && <div className='sidebar-overlay' onClick={() => selectNovelty('')} />}

            {/*  La pestaña que asoma a la izquierda. Al pasar el ratón despliega la barra (todo en CSS:
                 '.sidebar-tab:hover + .sidebar' en App.css, por eso va JUSTO antes del <aside>); un
                 toque o un clic la deja abierta, que es lo que sirve en el teléfono.  */}
            <button type='button' className='sidebar-tab' onClick={onToggleSidebar} aria-expanded={openBoleanSidebar || pinned}>
                Menú
            </button>

            <aside className={`sidebar ${!MODE_REGISTER || openBoleanSidebar || pinned ? 'sidebar--open' : ''} ${pinned ? 'sidebar--pinned' : ''}`}>
                {/* Local name header */}
                <div className='sidebar__header'>
                    {!isMobile || isTablet ? (
                        isLocalVisivility
                            ? <h2 className='sidebar__local-name'>{establishment?.name}</h2>
                            : <h2 className='sidebar__local-name sidebar__local-name--waiting'>Esperando...</h2>
                    ) : null}

                    {!isMobile && (
                        <button
                            type='button'
                            className={`sidebar__pin ${pinned ? 'sidebar__pin--active' : ''}`}
                            onClick={togglePin}
                            aria-pressed={pinned}
                            aria-label={pinned ? 'Desfijar barra lateral' : 'Fijar barra lateral'}
                            title={pinned ? 'Desfijar barra lateral' : 'Fijar barra lateral para dejarla visible'}
                        >
                            <svg className='sidebar__pin-icon' width='15' height='15' viewBox='0 0 24 24' fill={pinned ? 'currentColor' : 'none'} stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                                <path d='M12 17v5' />
                                <path d='M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z' />
                            </svg>
                        </button>
                    )}
                </div>

                {/* Navigation section */}
                <div className='sidebar__nav'>
                    <span className='sidebar__section-label'>Reportar</span>

                    {!isTablet ? (
                        <>
                            {menuItems.map(item => {
                                if (item.hideOnMobile && isMobile) return null;
                                return (
                                    <button
                                        key={item.id}
                                        className='sidebar__btn'
                                        onClick={e => selectNovelty(e.currentTarget.id)}
                                        id={item.id}
                                    >
                                        <svg className='sidebar__btn-icon' viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                            <path d={item.icon} />
                                        </svg>
                                        <span className='sidebar__btn-text'>{item.label}</span>
                                    </button>
                                );
                            })}

                            {configItems.length > 0 && (
                                <>
                                    <span className='sidebar__section-label' style={{ marginTop: '0.75rem' }}>Configuración</span>
                                    {configItems.map(item => (
                                        <button
                                            key={item.id}
                                            className='sidebar__btn'
                                            onClick={e => selectNovelty(e.currentTarget.id)}
                                            id={item.id}
                                        >
                                            <svg className='sidebar__btn-icon' viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                                <path d={item.icon} />
                                            </svg>
                                            <span className='sidebar__btn-text'>{item.label}</span>
                                        </button>

                                    ))}
                                </>
                            )}


                            <TabletDock />
                        </>
                    ) : (
                        <>
                            {tabletItems.map(item => (
                                <button
                                    key={item.id}
                                    className='sidebar__btn'
                                    onClick={e => selectNovelty(e.currentTarget.id)}
                                    id={item.id}
                                >
                                    <span className='sidebar__btn-text'>{item.label}</span>
                                </button>
                            ))}
                        </>
                    )}
                </div>

                {/* Footer actions */}
                <div className='sidebar__footer'>


                    <div className='w-full'>
                        <div className='w-full flex justify-start items-center gap-4 p-0'>
                            {userSelet?.img ? (
                                <img className='w-[40px] h-[50px] object-cover' src={userSelet.img} alt='avatar' />
                            ) : (
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                            )}
                            {/*  Quién eres: el nombre en el verde de la casa y el cargo en el ocre.
                                 Son los dos colores de la firma de marca, así que se leen como
                                 una pareja y no como dos avisos distintos.

                                 Venían escritos a mano y los dos eran ilegibles sobre la barra
                                 clara: el rosa #ff6fbb daba 2,28 : 1 y el cargo era BLANCO PURO,
                                 1,12 : 1 — no es que se leyera mal, es que no estaba. Ahora van
                                 por token: 5,31 y 5,25 : 1.                                     */}
                            <div>
                                <p className='font-bold text-jx-verde-texto text-[.9rem]'>{userSelet?.name} {userSelet?.surName}</p>
                                {
                                    userSelet?.jobInformation?.position && (
                                        <p className='font-medium text-jx-ocre-texto text-[.8rem]'>{userSelet?.jobInformation?.position}</p>
                                    )
                                }
                                <span>

                                </span>
                            </div>

                        </div>
                    </div>

                    <button className='sidebar__btn sidebar__btn_highlighted sidebar__btn--ghost' onClick={clearLocal} id='change-local'>
                        <svg className='sidebar__btn-icon' viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        <span className='sidebar__btn-text'>Cambiar establecimiento</span>
                    </button>

                    <button className='sidebar__btn sidebar__btn_highlighted sidebar__btn--danger' onClick={closeSesscion} id='logout'>
                        <svg className='sidebar__btn-icon' viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span className='sidebar__btn-text'>Cerrar sesión</span>
                    </button>
                </div>
            </aside>
        </>
    );
}

export default memo(AsideBar);