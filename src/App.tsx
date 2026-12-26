import './index.css';
import { Suspense, FC } from 'react';
import { HashRouter, Routes, Route } from "react-router-dom";
import "./App.css";
import { ProtectedRoutes } from './component/ProtetedRouters.jsx';
import AppInitializer from './component/AppInitializer.jsx';
import LoadingPage from './component/loanding/loadingPage.jsx';
import BoxModal from './component/BoxModal/BoxModal.jsx';
import { lazyWithRetry } from './libs/lazyWithRetry.js';
import { LimiteDeError } from './component/LimiteDeError.jsx';


//  TODAS LAS RUTAS SE CARGAN CON 'lazyWithRetry': reintenta automáticamente ante micro-cortes o despliegues
//  nuevos y, si aun así falla, LimiteDeError impide que toda la app quede en blanco.
const LoginUser = lazyWithRetry(() => import('./routes/form/Form.jsx'), 'LoginUser');
const Home = lazyWithRetry(() => import('@/routes/Home/Home'));
const ModalData = lazyWithRetry(() => import('./component/ModalData/ModalData.jsx'));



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
                    <LimiteDeError>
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
                    </LimiteDeError>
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