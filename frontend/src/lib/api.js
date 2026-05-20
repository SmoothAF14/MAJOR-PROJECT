import axios from "axios";

function normalizeBaseUrl(value) {
    if (!value) return value;
    return String(value).replace(/\/+$/, "");
}

const ENV_BACKEND_URL = normalizeBaseUrl(process.env.REACT_APP_BACKEND_URL);

// Sensible dev default: backend runs on port 8001 in this repo.
const DEFAULT_BACKEND_URL =
    typeof window !== "undefined"
        ? `${window.location.protocol}//${window.location.hostname}:8001`
        : "http://localhost:8001";

const BACKEND_URL = ENV_BACKEND_URL || DEFAULT_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

export const demoLogin = (data) => api.post("/auth/demo-login", data).then((r) => r.data);
export const getUser = (id) => api.get(`/users/${id}`).then((r) => r.data);
export const listOffers = (params) => api.get("/offers", { params }).then((r) => r.data);
export const createOffer = (data) => api.post("/offers", data).then((r) => r.data);
export const cancelOffer = (id, userId) =>
    api.delete(`/offers/${id}`, { params: { user_id: userId } }).then((r) => r.data);
export const executeTrade = (data) => api.post("/trade/execute", data).then((r) => r.data);
export const listTransactions = (params) =>
    api.get("/transactions", { params }).then((r) => r.data);
export const fetchLedger = () => api.get("/ledger").then((r) => r.data);
export const fetchAIInsights = () => api.get("/ai/insights").then((r) => r.data);
export const fetchMeter = (userId) =>
    api.get("/meter/live", { params: { user_id: userId } }).then((r) => r.data);
export const fetchStats = () => api.get("/stats").then((r) => r.data);
