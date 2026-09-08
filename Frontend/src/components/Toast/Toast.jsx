import {
  useState,
  useEffect,
  useCallback,
  createContext,
  useContext,
} from "react";
import {
  FiCheckCircle,
  FiXCircle,
  FiAlertCircle,
  FiInfo,
  FiX,
  FiAlertTriangle,
  FiBell,
  FiHelpCircle,
} from "react-icons/fi";
import { TOAST_TYPES } from "./toastTypes";
import "./Toast.css";

// Créer un contexte pour les toasts
const ToastContext = createContext(null);

/**
 * Hook personnalisé pour gérer les notifications
 */
export function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(
    (message, type = TOAST_TYPES.INFO, options = {}) => {
      const {
        duration = 5000,
        position = "top-right",
        icon = null,
        dismissible = true,
        pauseOnHover = true,
        onConfirm = null,
        onCancel = null,
      } = options;

      const id = Date.now() + Math.random();
      const toast = {
        id,
        message,
        type,
        position,
        icon,
        dismissible,
        pauseOnHover,
        duration,
        onConfirm,
        onCancel,
        createdAt: Date.now(),
      };

      setToasts((prev) => {
        const newToasts = [...prev, toast];
        return newToasts.slice(-5);
      });

      return id;
    },
    [],
  );

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setToasts([]);
  }, []);

  const success = useCallback(
    (message, options = {}) =>
      addToast(message, TOAST_TYPES.SUCCESS, {
        icon: <FiCheckCircle />,
        ...options,
      }),
    [addToast],
  );

  const error = useCallback(
    (message, options = {}) =>
      addToast(message, TOAST_TYPES.ERROR, {
        icon: <FiXCircle />,
        duration: 7000,
        ...options,
      }),
    [addToast],
  );

  const warning = useCallback(
    (message, options = {}) =>
      addToast(message, TOAST_TYPES.WARNING, {
        icon: <FiAlertTriangle />,
        ...options,
      }),
    [addToast],
  );

  const info = useCallback(
    (message, options = {}) =>
      addToast(message, TOAST_TYPES.INFO, {
        icon: <FiInfo />,
        ...options,
      }),
    [addToast],
  );

  const defaultToast = useCallback(
    (message, options = {}) =>
      addToast(message, TOAST_TYPES.DEFAULT, {
        icon: <FiBell />,
        ...options,
      }),
    [addToast],
  );

  const confirm = useCallback(
    (message, onConfirm, onCancel, options = {}) =>
      addToast(message, TOAST_TYPES.CONFIRM, {
        icon: <FiHelpCircle />,
        duration: 0,
        onConfirm,
        onCancel,
        ...options,
      }),
    [addToast],
  );

  return {
    toasts,
    addToast,
    removeToast,
    clearAll,
    success,
    error,
    warning,
    info,
    confirm,
    default: defaultToast,
  };
}

/**
 * Conteneur de notifications avec positions multiples
 */
export function ToastContainer({ toasts, onRemove }) {
  const positions = {
    "top-left": "toast-container-top-left",
    "top-right": "toast-container-top-right",
    "top-center": "toast-container-top-center",
    "bottom-left": "toast-container-bottom-left",
    "bottom-right": "toast-container-bottom-right",
    "bottom-center": "toast-container-bottom-center",
  };

  // Grouper les toasts par position
  const toastsByPosition = toasts.reduce((acc, toast) => {
    const position = toast.position || "top-right";
    if (!acc[position]) acc[position] = [];
    acc[position].push(toast);
    return acc;
  }, {});

  return (
    <>
      {Object.entries(positions).map(([position, className]) => {
        const positionToasts = toastsByPosition[position] || [];
        if (positionToasts.length === 0) return null;

        return (
          <div key={position} className={`toast-container ${className}`}>
            {positionToasts.map((toast) => (
              <Toast
                key={toast.id}
                toast={toast}
                onClose={() => onRemove(toast.id)}
              />
            ))}
          </div>
        );
      })}
    </>
  );
}

/**
 * Composant Toast individuel avec fonctionnalités avancées
 */
function Toast({ toast, onClose }) {
  const [isExiting, setIsExiting] = useState(false);
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);

  const {
    message,
    type = TOAST_TYPES.INFO,
    icon,
    duration = 5000,
    pauseOnHover = true,
    dismissible = true,
    onConfirm,
    onCancel,
  } = toast;

  // Gestion de la barre de progression et fermeture automatique
  useEffect(() => {
    if (duration === 0 || isPaused) return;

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);

      if (remaining <= 0) {
        setIsExiting(true);
        setTimeout(() => onClose(), 300);
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [duration, isPaused, onClose]);

  const handleMouseEnter = () => {
    if (pauseOnHover) setIsPaused(true);
  };

  const handleMouseLeave = () => {
    if (pauseOnHover) setIsPaused(false);
  };

  const handleClose = () => {
    if (isExiting) return;
    setIsExiting(true);
    setTimeout(() => onClose(), 300);
  };

  const handleConfirm = () => {
    if (onConfirm) onConfirm();
    handleClose();
  };

  const handleCancel = () => {
    if (onCancel) onCancel();
    handleClose();
  };

  const getDefaultIcon = () => {
    switch (type) {
      case TOAST_TYPES.SUCCESS:
        return <FiCheckCircle />;
      case TOAST_TYPES.ERROR:
        return <FiXCircle />;
      case TOAST_TYPES.WARNING:
        return <FiAlertTriangle />;
      case TOAST_TYPES.CONFIRM:
        return <FiHelpCircle />;
      case TOAST_TYPES.INFO:
        return <FiInfo />;
      default:
        return <FiBell />;
    }
  };

  const isConfirm = type === TOAST_TYPES.CONFIRM;

  return (
    <div
      className={`toast toast-${type} ${isExiting ? "toast-exit" : ""}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="alert"
      aria-live="polite"
      aria-atomic="true"
    >
      {/* Barre de progression */}
      {duration > 0 && (
        <div className="toast-progress">
          <div
            className="toast-progress-bar"
            style={{
              width: `${progress}%`,
              transition: isPaused ? "none" : "width 50ms linear",
            }}
          />
        </div>
      )}

      <div className="toast-content">
        {/* Icône */}
        <div className="toast-icon-wrapper">
          <div className="toast-icon">{icon || getDefaultIcon()}</div>
        </div>

        {/* Contenu */}
        <div className="toast-body">
          <p className="toast-message">{message}</p>
        </div>

        {/* Bouton de fermeture */}
        {!isConfirm && dismissible && (
          <button
            className="toast-close"
            onClick={handleClose}
            aria-label="Fermer"
          >
            <FiX size={18} />
          </button>
        )}
      </div>

      {/* Actions de confirmation */}
      {isConfirm && (
        <div className="toast-actions">
          <button
            className="toast-action-btn toast-action-btn-cancel"
            onClick={handleCancel}
          >
            Annuler
          </button>
          <button
            className="toast-action-btn toast-action-btn-primary"
            onClick={handleConfirm}
          >
            Oui, remplacer
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Composant ToastProvider pour une intégration facile
 */
export function ToastProvider({ children }) {
  const { toasts, removeToast, ...toastMethods } = useToast();

  return (
    <ToastContext.Provider value={{ toasts, removeToast, ...toastMethods }}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

/**
 * Hook personnalisé pour utiliser les toasts globalement
 * À utiliser au lieu de useToast() pour accéder aux toasts du provider
 */
export function useGlobalToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Fallback: créer un hook local si utilisé en dehors du provider
    return useToast();
  }
  return context;
}

export default {
  useToast,
  ToastContainer,
  ToastProvider,
  TOAST_TYPES,
};
