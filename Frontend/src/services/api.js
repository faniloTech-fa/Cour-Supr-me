import axios from "axios";
import API_ROUTES from "./apiRoutes";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8002/api"
).replace(/\/+$/, "");

export const BACKEND_URL = API_BASE_URL.replace(/\/api$/, "");

export const buildBackendUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `${BACKEND_URL}${url}`;
  return url;
};

/**
 * Instance Axios configurée pour consommer l'API backend
 * Configuration centralisée pour tous les appels API
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 60 secondes pour les requêtes avec beaucoup de données
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

/**
 * Intercepteur de requête
 * Ajoute le token JWT aux headers si disponible
 * Gère les FormData correctement en supprimant le Content-Type pour laisser le navigateur le gérer
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // ⚠️ IMPORTANT: Si la requête envoie FormData, supprimer le Content-Type
    // Laisser le navigateur/axios auto-détecter et configurer le boundary
    // Aussi garder Accept: application/json pour que le serveur retourne du JSON
    if (config.data instanceof FormData) {
      // Supprimer le Content-Type pour laisser axios/navigateur le gérer automatiquement
      delete config.headers["Content-Type"];
      // Garder Accept pour recevoir du JSON
      config.headers["Accept"] = "application/json";
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

/**
 * Intercepteur de réponse
 * Gère les erreurs d'authentification
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const originalRequest = error.config;

    // Gestion des erreurs 401 (token expiré / non authentifié)
    if (error.response?.status === 401 && !originalRequest?._retry) {
      // Attempt to refresh token transparently and replay requests
      if (!api._isRefreshing) {
        api._isRefreshing = true;
        api._refreshSubscribers = [];

        api
          .post(API_ROUTES.AUTH.REFRESH)
          .then((res) => {
            const newToken = res.data?.access_token || res.data?.token;
            if (newToken) {
              localStorage.setItem("auth_token", newToken);
              api.defaults.headers.common["Authorization"] =
                `Bearer ${newToken}`;
              // notify subscribers
              api._refreshSubscribers.forEach((cb) => cb(newToken));
            } else {
              throw new Error("No token in refresh response");
            }
          })
          .catch((refreshErr) => {
            // Refresh failed: clear session and redirect to login
            localStorage.removeItem("auth_token");
            localStorage.removeItem("savedUsername");
            localStorage.removeItem("userRole");
            localStorage.removeItem("userRoleRaw");
            localStorage.removeItem("userIsAdmin");
            window.location.href = "/login";
            return Promise.reject(refreshErr);
          })
          .finally(() => {
            api._isRefreshing = false;
          });
      }

      // Queue the original request until the refresh is done
      return new Promise((resolve, reject) => {
        const subscribe = (token) => {
          try {
            originalRequest._retry = true;
            originalRequest.headers["Authorization"] = `Bearer ${token}`;
            resolve(api(originalRequest));
          } catch (e) {
            reject(e);
          }
        };

        api._refreshSubscribers = api._refreshSubscribers || [];
        api._refreshSubscribers.push(subscribe);
      });
    }

    // Gestion des erreurs 403 (non autorisé)
    if (error.response?.status === 403) {
      console.error(
        "Accès refusé: rôle insuffisant ou permissions insuffisantes",
      );
    }

    return Promise.reject(error);
  },
);

export default api;
