import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getSocketBaseUrl() {
  return import.meta.env.VITE_SOCKET_URL || window.location.origin;
}

export default api;
