import IP from './api_conexion';
import axiosInstance from './instanceAxios';


// getSchedule = «el horario de monitoreo entero del local» (GET /schedule/idLocal=<_id>): el documento de Schedules tal
// cual lo guarda la API —dayMonitoring (los rangos de cada día de la semana, con su tipo), dayMonitoringWinter y
// usesUsTimezone (el horario de invierno de USA), shiftChange y shiftChangeWinter (el cambio de turno de cada día)—,
// o null si el local no tiene horario (la API responde 404).
export const getSchedule = (id) => {
    return axiosInstance.get(`${IP}/schedule/idLocal=${id}`)
        .then(response => (Array.isArray(response.data) ? response.data[0] ?? null : response.data ?? null))
        .catch(error => {
            if (error?.response?.status === 404) return null;
            throw error;
        });
};


// getEstablishmentByIdFull = «el local entero»: con sus tiempos de servicio, sus platos, sus gerentes y, en 'schedule',
// TODO su horario (getSchedule; pedido del usuario, 2026-12-05). El horario no viene en el local —la API lo guarda
// aparte, por su _id—, así que se pide a la vez. Si no se puede traer, el local llega igual, con 'schedule' en null:
// el horario no es motivo para quedarse sin gerentes ni platos.
// Devuelve la respuesta de axios del local, con el horario dentro de response.data.
export const getEstablishmentByIdFull = (id) => {
    const schedule = getSchedule(id).catch(error => {
        console.log('No se pudo traer el horario del local', error);
        return null;
    });

    return axiosInstance.get(`${IP}/local/id=${id}?populate=timeServices shedules dishes managers`)
        .then(async response => ({ ...response, data: response.data ? { ...response.data, schedule: await schedule } : response.data }));
};


// getTimeServices = «los tiempos de servicio configurados del local»: { firstAtenttion, TableCleaning, … }, o null si
// el local no los tiene. Solo con 'timeServices' poblado: sin los platos ni los gerentes, que aquí no hacen falta.
export const getTimeServices = (id) => {
    return new Promise((resolve, reject) => {
        axiosInstance.get(`${IP}/local/id=${id}?populate=timeServices`)
            .then(response => {
                const timeServices = response.data?.timeServices;
                resolve(timeServices && typeof timeServices === 'object' ? timeServices : null);
            })
            .catch(error => reject(error));
    });
};


// getDishes = «la carta del local»: sus platos ({ _id, nameDishe, category… }), o [] si no tiene. Solo con 'dishes'
// poblado: la versión ligera del local los trae como simples _id.
export const getDishes = (id) => {
    return new Promise((resolve, reject) => {
        axiosInstance.get(`${IP}/local/id=${id}?populate=dishes`)
            .then(response => {
                const dishes = response.data?.dishes;
                resolve(Array.isArray(dishes) ? dishes.filter(dish => dish && typeof dish === 'object') : []);
            })
            .catch(error => reject(error));
    });
};