const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api';
const TOKEN_KEY = 'ft_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const STATUS_MESSAGES = {
  401: 'Session expirée ou identifiants invalides.',
  403: 'Accès refusé.',
  429: 'Trop de requêtes. Réessaie dans une minute.',
};

async function request(path, options = {}) {
  const token = getToken();
  let res;

  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    const error = new Error('Serveur inaccessible. Vérifie que l’API est démarrée.');
    error.status = 0;
    throw error;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const apiMessage = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    const message = res.status === 429 ? STATUS_MESSAGES[429] : apiMessage ?? STATUS_MESSAGES[res.status] ?? 'Requête échouée.';
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}

const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
  del: (path) => request(path, { method: 'DELETE' }),
};

export const authApi = {
  signup: (body) => api.post('/auth/signup', body),
  signin: (body) => api.post('/auth/signin', body),
  whoami: () => api.get('/auth/whoami'),
};

export const favoritesApi = {
  list: () => api.get('/v1/user/me/favoris'),
  addDriver: (driverKey) => api.post(`/v1/user/me/favoris/pilotes/${encodeURIComponent(driverKey)}`),
  removeDriver: (driverKey) => api.del(`/v1/user/me/favoris/pilotes/${encodeURIComponent(driverKey)}`),
  addCircuit: (circuitKey) => api.post(`/v1/user/me/favoris/circuits/${encodeURIComponent(circuitKey)}`),
  removeCircuit: (circuitKey) => api.del(`/v1/user/me/favoris/circuits/${encodeURIComponent(circuitKey)}`),
  addRace: (sessionKey) => api.post(`/v1/user/me/favoris/courses/${encodeURIComponent(sessionKey)}`),
  removeRace: (sessionKey) => api.del(`/v1/user/me/favoris/courses/${encodeURIComponent(sessionKey)}`),
};

export const userApi = {
  list: () => api.get('/user'),
  getOne: (id) => api.get(`/user/${id}`),
  update: (id, body) => api.patch(`/user/${id}`, body),
  remove: (id) => api.del(`/user/${id}`),
};
