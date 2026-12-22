import { createSlice } from '@reduxjs/toolkit';

// Configuración de reporte del establecimiento seleccionado (`DocumentConfig` de api_jarvis365).
// Expone propiedades como `groupProcessesByCategory` para que los formularios de Demoras
// puedan agrupar o no los platos por categoría.
const documentConfig = createSlice({
    name: 'documentConfig',
    initialState: null,
    reducers: {
        setDocumentConfig: (state, action) => action.payload ?? null,
    },
});

export const { setDocumentConfig } = documentConfig.actions;
export default documentConfig.reducer;
