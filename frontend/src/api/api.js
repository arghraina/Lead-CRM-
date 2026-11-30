import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:7000"
});

export const getServices = () => api.get("/services");
export const getDependencies = () => api.get("/dependencies");

export const getTraces = () => api.get("/traces");
export const getTraceDetails = (traceId) => api.get(`/traces/${traceId}`);

export const getLogs = () => api.get("/logs");
export const getLogsByTraceId = (traceId) => api.get(`/logs/${traceId}`);

export function deleteTrace(traceId) {
    return api.delete(`/traces/${traceId}`);
}

export const detectIncident = () => api.post("/incidents/detect");
export const getIncidents = () => api.get("/incidents");
export const getIncidentDetails = (id) => api.get(`/incidents/${id}`);
export const analyzeIncident = (id) => api.post(`/incidents/${id}/analyze`);

export const setPaymentMode = (mode) => api.post("/demo/payment-mode", { mode });

export const setDemoServiceMode = (serviceName, mode) => {
    return api.post("/demo/service-mode", {
        serviceName,
        mode
    });
};

export const resetDemoModes = () => api.post("/demo/reset-modes");

export const runDemoOrder = () => {
    return api.post("/demo/order", {
        userId: 1,
        productId: 101,
        amount: 999
    });
};

export default api;