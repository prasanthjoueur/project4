import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:4000',
  timeout: 10000
});

api.interceptors.request.use((config) => {
  const raw = localStorage.getItem('land_guardian_auth');
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.token) {
        config.headers.Authorization = `Bearer ${parsed.token}`;
      }
    } catch {
      localStorage.removeItem('land_guardian_auth');
    }
  }
  return config;
});

export default api;
