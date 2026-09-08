import { useCallback } from "react";

/**
 * Hook custom pour les notifications toast
 * Fournit les méthodes success et error (mémorisées pour éviter boucles infinies)
 */
export const useToast = () => {
  const success = useCallback((message) => {
    console.log("✅ " + message);
  }, []);

  const error = useCallback((message) => {
    console.error("❌ " + message);
  }, []);

  return {
    success,
    error,
  };
};
