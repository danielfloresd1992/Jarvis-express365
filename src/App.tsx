import './index.css';
import { lazy, Suspense, FC } from 'react';
import { HashRouter, Routes, Route } from "react-router-dom";
import "./App.css";
import { ProtectedRoutes } from './component/ProtetedRouters.jsx';
import AppInitializer from './component/AppInitializer.jsx';
import LoadingPage from './component/loanding/loadingPage.jsx';
import BoxModal from './component/BoxModal/BoxModal.jsx';


//  TODAS LAS RUTAS SE CARGAN CON 'lazy' (pedido del usuario, 2026-12-05, como los formularios de Demoras): cada pantalla
//  se descarga al entrar en ella, y mientras tanto su 'Suspense' enseña la barra de carga. LoginUser se exporta con
//  nombre (export { LoginUser }) y lazy solo entiende el 'default': por eso el .then.
const LoginUser = lazy(() => import('./routes/form/Form.jsx').then(module => ({ default: module.LoginUser })));
const Home = lazy(() => import('@/routes/Home/Home'));
const ModalData = lazy(() => import('./component/ModalData/ModalData.jsx'));



const NotFount: FC = () => (
    <div
        style={{
            width: '100%',
            height: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            flexDirection: 'column',
            gap: '0.5rem',
            background: 'linear-gradient(135deg, #f0f5ea 0%, #e7efdc 40%, #dde7cc 100%)',
            fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif"
        }}
    >
        <h1 style={{ color: '#2d5a00', fontSize: '4rem', fontWeight: 800, margin: 0 }}>404</h1>
        <p style={{ color: '#475569', fontSize: '1.1rem' }}><b>Página no encontrada</b></p>
    </div>
);



const App: FC = () => {
    return (
        <HashRouter>
            <AppInitializer>
                <div className="App">
                    <Routes>

                        <Route
                            path={'/'}
                            element={
                                <Suspense fallback={<LoadingPage />}>
                                    <LoginUser />
                                </Suspense>
                            }
                        />


                        <Route
                            path={'/home'}
                            element={
                                <ProtectedRoutes>
                                    <Suspense fallback={<LoadingPage />}>
                                        <Home />
                                    </Suspense>
                                </ProtectedRoutes>
                            }
                        />


                        <Route path={'/ModalData'} element={
                            <ProtectedRoutes>
                                <Suspense fallback={<LoadingPage />}>
                                    <ModalData />
                                </Suspense>
                            </ProtectedRoutes>
                        }
                        />


                        <Route path="*" element={<NotFount />} />
                    </Routes>
                </div>
            </AppInitializer>

            {/*  La ventana de aviso de toda la aplicación: una sola, aquí en la raíz. Se abre con
                 dispatch(showBoxModal({ … })) o con el hook useBoxModal (store/slices/boxModal.js).
                 Fuera de AppInitializer, para que también avise en el inicio de sesión.  */}
            <BoxModal />
        </HashRouter>
    );
};



export default App;