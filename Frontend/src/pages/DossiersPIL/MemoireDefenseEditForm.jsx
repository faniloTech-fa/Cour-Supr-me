import { useState, useEffect } from "react";
import api from "../../services/api";
import { useGlobalToast } from "../../components/Toast/Toast";
import { API_ROUTES } from "../../services/apiRoutes";
import {
  FiX,
  FiSave,
  FiRotateCcw,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";
import "./DossiersPILList.css";

// Constantes de validation
const requiredFields = [
  "date_depot_defense",
  "expediteur",
  "ref_notification_defense",
];
const fieldLabels = {
  date_depot_defense: "Date Dépôt Mémoire Défense",
  expediteur: "Expéditeur",
  ref_notification_defense: "Référence Notification Défense",
};

/**
 * Composant MemoireDefenseEditForm - Formulaire de modification de mémoire défense
 * @param {Object} props - Props du composant
 * @param {boolean} props.isOpen - État d'ouverture du modal
 * @param {Object} props.memoire - Le mémoire défense à modifier
 * @param {number} props.dossierId - ID du dossier propriétaire
 * @param {function} props.onClose - Callback pour fermer le modal
 * @param {function} props.onSuccess - Callback après succès
 * @param {Object} props.toast - Objet avec fonctions success et error (du parent)
 */
export default function MemoireDefenseEditForm({
  isOpen,
  memoire,
  dossierId,
  onClose,
  onSuccess,
  toast = null,
}) {
  const [formData, setFormData] = useState({
    date_depot_defense: "",
    expediteur: "",
    ref_notification_defense: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState({});

  // Utiliser le hook global du provider si disponible, sinon utiliser le prop du parent
  const globalToast = useGlobalToast();
  const { success, error: showError } = toast || globalToast;

  useEffect(() => {
    if (isOpen && memoire) {
      const dateValue = memoire.date_depot_defense
        ? new Date(memoire.date_depot_defense).toISOString().split("T")[0]
        : "";

      const data = {
        date_depot_defense: dateValue,
        expediteur: memoire.expediteur || "",
        ref_notification_defense: memoire.ref_notification_defense || "",
      };

      setFormData(data);
      setOriginalData(data);
      setErrors({});
    }
  }, [memoire, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // ref_notification_defense est IMMUABLE - ignorer les tentatives de modification
    if (name === "ref_notification_defense") {
      console.warn(
        "⚠️ Tentative de modification d'une référence immuable - ignorée",
      );
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    requiredFields.forEach((field) => {
      const value = formData[field];
      if (!value || (typeof value === "string" && value.trim() === "")) {
        newErrors[field] = `${fieldLabels[field]} est obligatoire`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("handleSubmit called", { formData, loading });

    if (!validateForm()) {
      console.warn("Validation failed");
      showError("Veuillez remplir tous les champs obligatoires");
      return;
    }

    // Use dossierId from props or fallback to memoire.dossier_pil_id
    const actualDossierId = dossierId || memoire?.dossier_pil_id;
    if (!actualDossierId) {
      console.error("❌ ERROR: No dossierId found");
      showError("Erreur: ID du dossier introuvable");
      return;
    }

    setLoading(true);

    try {
      console.log("Submitting form data:", formData, { actualDossierId });

      const updateData = {
        date_depot_defense: formData.date_depot_defense,
        expediteur: formData.expediteur.trim(),
      };

      // ref_notification_defense est IMMUABLE - forcer sa valeur originale
      if (
        formData.ref_notification_defense !==
        originalData.ref_notification_defense
      ) {
        updateData.ref_notification_defense =
          originalData.ref_notification_defense;
        console.log("✅ Référence immuable - valeur originale conservée");
      }

      const response = await api.put(
        API_ROUTES.DOSSIERS_PIL.UPDATE_MEMOIRE_DEFENSE(actualDossierId),
        updateData,
      );

      console.log("Update successful:", response.data);

      // Récupérer le dossier complet avec le mémoire mis à jour
      const dossierResponse = await api.get(`/dossiers-pil/${actualDossierId}`);
      const completeDossier = dossierResponse.data?.data;

      success("✅ Mémoire défense mis à jour avec succès !");

      if (onSuccess) {
        // Passer le dossier complet avec le mémoire au callback
        onSuccess(completeDossier);
      }

      setTimeout(() => onClose(), 1500);
    } catch (err) {
      console.error("Error updating memoire:", err);
      const errorInfo = {
        status: err.response?.status,
        statusText: err.response?.statusText,
        message: err.message,
        code: err.code,
        timeout: err.code === "ECONNABORTED" ? true : false,
        responseData: err.response?.data,
      };

      console.error("❌ Erreur détaillée:", errorInfo);

      if (err.response?.status === 422) {
        // Erreur de validation
        const responseMessage = err.response?.data?.message || "";
        const validationErrors = err.response?.data?.errors;

        if (validationErrors && typeof validationErrors === "object") {
          const firstError = Object.values(validationErrors)[0];
          const errorMessage = Array.isArray(firstError)
            ? firstError[0]
            : firstError;
          showError(`Erreur de validation: ${errorMessage}`);
        } else {
          showError(responseMessage || "Erreur de validation des données");
        }
      } else if (err.code === "ECONNABORTED") {
        showError(
          "Délai d'attente dépassé. Le serveur met trop de temps à répondre. Veuillez réessayer.",
        );
      } else if (!err.response) {
        showError("Erreur de connexion. Vérifiez votre connexion réseau.");
      } else {
        showError(
          err.response?.data?.message ||
            "Erreur lors de la mise à jour du mémoire défense",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData(originalData);
    setErrors({});
  };

  if (!isOpen || !memoire) return null;

  return (
    <div className="dossiers-pil-edit-form-overlay" onClick={onClose}>
      <div
        className="dossiers-pil-edit-form-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dossiers-pil-edit-form-header">
          <div className="edit-form-header-content">
            <h2>Modifier Mémoire Défense</h2>
            <p className="edit-form-subtitle">
              Modifiez les informations du mémoire défense
            </p>
          </div>
          <button
            className="edit-form-close-btn"
            onClick={onClose}
            disabled={loading}
            title="Fermer"
          >
            <FiX />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="dossiers-pil-edit-form">
          <div className="edit-form-content">
            {/* Détails Mémoire Défense */}
            <div className="form-section">
              <div className="section-header">
                <FiAlertCircle className="section-icon required" />
                <h3>Détails Mémoire Défense</h3>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="date_depot_defense">
                    Date Dépôt Mémoire Défense{" "}
                    <span className="required">*</span>
                  </label>
                  <input
                    id="date_depot_defense"
                    type="date"
                    name="date_depot_defense"
                    value={formData.date_depot_defense}
                    onChange={handleChange}
                    className={
                      errors.date_depot_defense
                        ? "form-input error"
                        : "form-input"
                    }
                  />
                  {errors.date_depot_defense && (
                    <span className="error-message">
                      {errors.date_depot_defense}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="expediteur">
                    Expéditeur <span className="required">*</span>
                  </label>
                  <input
                    id="expediteur"
                    type="text"
                    name="expediteur"
                    value={formData.expediteur}
                    onChange={handleChange}
                    placeholder="Ex: Maître Dupont, Cabinet Juridique..."
                    className={
                      errors.expediteur ? "form-input error" : "form-input"
                    }
                  />
                  {errors.expediteur && (
                    <span className="error-message">{errors.expediteur}</span>
                  )}
                </div>
              </div>

              {/* Référence Notification Défense (Obligatoire) */}
              <div className="form-grid" style={{ marginTop: "20px" }}>
                <div className="form-group">
                  <label htmlFor="ref_notification_defense">
                    Référence Notification Défense{" "}
                    <span className="required">*</span>
                  </label>
                  <div
                    className="form-input"
                    style={{
                      backgroundColor: "#f3f4f6",
                      color: "#6b7280",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontWeight: "bold",
                    }}
                  >
                    <FiCheckCircle style={{ color: "#10b981" }} />
                    <span>
                      {formData.ref_notification_defense || "REF-DEF-YYYY-XX"}
                    </span>
                  </div>
                  {errors.ref_notification_defense && (
                    <span className="error-message">
                      {errors.ref_notification_defense}
                    </span>
                  )}
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "#6b7280",
                      marginTop: "4px",
                      fontStyle: "italic",
                    }}
                  >
                    Référence immuable générée au format:{" "}
                    <strong>REF-DEF-YYYY-XX</strong>
                  </p>
                </div>
              </div>
            </div>

            {/* Info sur la modification */}
            <div className="form-info">
              <FiCheckCircle className="info-icon" />
              <div className="info-content">
                <strong>À propos de la modification :</strong>
                <ul>
                  <li>
                    La date de dépôt, l'expéditeur et la Référence Notification
                    Défense sont <strong>obligatoires</strong>
                  </li>
                  <li>
                    L'expéditeur doit être le nom de la personne ou autorité qui
                    a produit le mémoire
                  </li>
                  <li>
                    La Référence Notification Défense est{" "}
                    <strong>immuable</strong> et générée automatiquement au
                    format <strong>REF-DEF-YYYY-XX</strong>
                  </li>
                  <li>
                    Cette référence est le <strong>numéro unique</strong> de ce
                    mémoire défense et ne peut pas être modifiée
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
              disabled={loading}
            >
              <FiRotateCcw /> Réinitialiser
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onClose}
              disabled={loading}
            >
              <FiX /> Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              <FiSave /> {loading ? "Mise à jour en cours..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
