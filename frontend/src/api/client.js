import axios from 'axios';

// Adresse du backend :
// - en local, vide : Vite redirige /api vers Spring Boot (voir vite.config.js)
// - en ligne (Vercel), VITE_API_URL = adresse publique du backend, ex. https://mon-backend.onrender.com
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const api = axios.create({ baseURL: `${API_URL}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// jeton expiré ou invalide -> retour à la page de connexion
api.interceptors.response.use(
  (res) => {
    // une page HTML au lieu du JSON (ex. Vercel renvoie index.html quand VITE_API_URL manque) :
    // le backend n'est pas joint -> erreur « réseau » plutôt qu'un plantage de la page
    if (String(res.headers?.['content-type'] || '').includes('text/html')) {
      return Promise.reject(Object.assign(new Error('Backend injoignable (réponse HTML)'), { config: res.config }));
    }
    return res;
  },
  (error) => {
    if (error.response?.status === 401 && !error.config.url.startsWith('/auth/')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * Identifiant aléatoire propre à ce navigateur (gardé dans localStorage).
 * Il sert à limiter les réponses anonymes à un envoi par navigateur.
 */
export function getBrowserId() {
  let id = localStorage.getItem('browserId');
  if (!id) {
    id = crypto.randomUUID
      ? crypto.randomUUID()
      : // repli pour les pages non sécurisées (http://adresse-ip) où randomUUID n'existe pas
        '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
          (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
    localStorage.setItem('browserId', id);
  }
  return id;
}

export const browserHeaders = () => ({ 'X-Browser-Id': getBrowserId() });

/** Code d'erreur à traduire avec t(`errors.${code}`) */
export function errorCode(error) {
  if (!error.response) return 'NETWORK';
  // réponse qui n'est pas du JSON (ex. page 404 de Vercel) : le backend n'est pas joignable
  if (typeof error.response.data !== 'object' || error.response.data === null) return 'NETWORK';
  const code = error.response.data?.error;
  // seuls nos codes métier (ex. EMAIL_TAKEN) sont traduits ; les erreurs Spring ("Not Found"…) -> message générique
  return typeof code === 'string' && /^[A-Z_]+$/.test(code) ? code : 'DEFAULT';
}

export default api;
