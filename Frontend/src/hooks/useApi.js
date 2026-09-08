import { useState, useCallback } from "react";
import api from "../services/api";

/**
 * Hook personnalisé pour simplifier les appels API
 * Gère l'état de chargement, les données et les erreurs
 * @param {string} url - L'URL de l'endpoint
 * @param {string} method - La méthode HTTP (get, post, put, delete, patch)
 * @param {any} initialData - Les données initiales
 * @returns {Object} { data, loading, error, execute, reset }
 */
export const useApi = (url, method = "get", initialData = null) => {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(
    async (config = {}) => {
      try {
        setLoading(true);
        setError(null);

        const response = await api[method](url, config.data || config);
        setData(response.data);
        return response.data;
      } catch (err) {
        const message =
          err.response?.data?.message ||
          err.message ||
          "Une erreur est survenue";
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [url, method],
  );

  const reset = useCallback(() => {
    setData(initialData);
    setError(null);
    setLoading(false);
  }, [initialData]);

  return { data, loading, error, execute, reset };
};

export default useApi;
