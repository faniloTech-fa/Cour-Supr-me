import { useState, useEffect, useCallback } from "react";
import api from "../../services/api";
import { useGlobalToast } from "../../components/Toast/Toast";
import { API_ROUTES } from "../../services/apiRoutes";
import {
  FiX,
  FiSave,
  FiRotateCcw,
  FiAlertCircle,
  FiCheckCircle,
  FiLoader,
} from "react-icons/fi";
import "./DossiersPILList.css";

/**
 * Composant RequettePourvoiForm - Formulaire d'ajout de requête de pourvoi
 * @param {Object} props - Props du composant
 * @param {boolean} props.isOpen - État d'ouverture du modal
 * @param {function} props.onClose - Callback pour fermer le modal
 * @param {function} props.onSuccess - Callback après succès
 * @param {Object} props.toast - Objet avec fonctions success et error (du parent)
 */
export default function RequettePourvoiForm({
  isOpen,
  onClose,
  onSuccess,
  toast = null,
}) {
  const [dossiersDisponibles, setDossiersDisponibles] = useState([]);
  const [selectedDossierId, setSelectedDossierId] = useState("");
  const [formData, setFormData] = useState({
    date_depot_pourvoi: "",
  });

  const [loading, setLoading] = useState(false);
  const [loadingDossiers, setLoadingDossiers] = useState(false);
  const [errors, setErrors] = useState({});

  // Utiliser le hook global du provider si disponible, sinon utiliser le prop du parent
  const globalToast = useGlobalToast();
  const { success, error: showError } = toast || globalToast;

  const requiredFields = ["date_depot_pourvoi"];

  const fieldLabels = {
    date_depot_pourvoi: "Date Dépôt Pourvoi",
  };

  // Charger les dossiers sans requête de pourvoi
  const loadAvailableDossiers = useCallback(async () => {
    setLoadingDossiers(true);
    try {
      console.log("📋 Chargement des dossiers disponibles...");
      const response = await api.get(
        `/dossiers-pil?page=1&per_page=100&type=without-pourvoi`,
      );
      setDossiersDisponibles(response.data.data || []);
      console.log(
        `✅ ${response.data.data?.length || 0} dossier(s) disponible(s)`,
      );
    } catch (err) {
      console.error("Erreur lors du chargement des dossiers:", err);
      showError("Erreur lors du chargement des dossiers disponibles");
    } finally {
      setLoadingDossiers(false);
    }
  }, [showError]);

  useEffect(() => {
    if (isOpen) {
      loadAvailableDossiers();
    }
  }, [isOpen, loadAvailableDossiers]);

  const handleDossierChange = (e) => {
    const dossierId = e.target.value;
    setSelectedDossierId(dossierId);
    // Réinitialiser les données du formulaire quand on change de dossier
    setFormData({
      date_depot_pourvoi: "",
    });
    setErrors({});
  };

  const handleChange = useCallback(
    (e) => {
      const { name, value } = e.target;
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));

      // Effacer l'erreur du champ si l'utilisateur commence à taper
      if (errors[name]) {
        setErrors((prev) => ({
          ...prev,
          [name]: "",
        }));
      }
    },
    [errors],
  );

  const validateForm = () => {
    const newErrors = {};

    if (!selectedDossierId) {
      newErrors.dossierId = "Veuillez sélectionner un dossier PIL";
    }

    requiredFields.forEach((field) => {
      if (!formData[field] || formData[field].trim?.() === "") {
        newErrors[field] = `${fieldLabels[field]} est obligatoire`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      showError("Veuillez remplir tous les champs obligatoires");
      return;
    }

    setLoading(true);
    try {
      console.log("📤 Envoi de la requête de pourvoi...");
      const startTime = performance.now();

      const payload = {
        date_depot_pourvoi: formData.date_depot_pourvoi,
        // Le backend générera la référence complète REF-POURVOI-YYYY-XX automatiquement
      };

      const response = await api.post(
        API_ROUTES.DOSSIERS_PIL.ADD_REQUETTE_POURVOI(selectedDossierId),
        payload,
      );

      const endTime = performance.now();
      const duration = (endTime - startTime).toFixed(2);

      console.log(
        `✅ Requête créée avec succès (${duration}ms):`,
        response.data?.data,
      );

      const requetteData = response.data?.data;
      success(
        `Requête créée avec succès - Réf: ${requetteData?.ref_notification_pourvoi}`,
      );
      handleReset();

      if (onSuccess) {
        onSuccess(requetteData);
      }

      // Attendre 1.5 seconde avant de fermer pour que l'utilisateur voie le message
      setTimeout(() => onClose(), 1500);
    } catch (err) {
      const errorInfo = {
        status: err.response?.status,
        statusText: err.response?.statusText,
        message: err.message,
        code: err.code,
        timeout: err.code === "ECONNABORTED" ? true : false,
        responseData: err.response?.data,
      };

      console.error("❌ Erreur lors de la création de la requête:", errorInfo);

      if (err.response?.status === 422) {
        // Erreur de validation
        const validationErrors = err.response?.data?.errors;
        if (validationErrors && typeof validationErrors === "object") {
          const firstError = Object.values(validationErrors)[0];
          const errorMessage = Array.isArray(firstError)
            ? firstError[0]
            : firstError;
          showError(`Erreur de validation: ${errorMessage}`);
          console.error(
            "❌ Erreurs de validation détaillées:",
            validationErrors,
          );
        } else {
          showError(
            err.response?.data?.message || "Erreur de validation des données",
          );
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
            "Erreur lors de la création de la requête de pourvoi",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      date_depot_pourvoi: "",
    });
    setErrors({});
  };

  if (!isOpen) return null;

  return (
    <div className="dossiers-pil-form-overlay" onClick={onClose}>
      <div
        className="dossiers-pil-form-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="dossiers-pil-form-header">
          <div className="form-header-content">
            <h2>Nouvelle Requête de Pourvoi</h2>
            <p className="form-subtitle">
              Ajouter une nouvelle requête de pourvoi au dossier
            </p>
          </div>
          <button
            className="form-close-btn"
            onClick={onClose}
            disabled={loading || loadingDossiers}
            title="Fermer"
          >
            <FiX />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="dossiers-pil-form">
          <div className="form-content">
            {/* Section Sélection Dossier PIL */}
            <div className="form-section">
              <div className="section-header">
                <FiAlertCircle className="section-icon required" />
                <h3>Sélection du Dossier PIL</h3>
                <span className="required-text">* Obligatoire</span>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="dossier_pil">
                    Dossier PIL <span className="required">*</span>
                  </label>
                  {loadingDossiers ? (
                    <div
                      className="form-input"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        color: "#6b7280",
                      }}
                    >
                      <FiLoader className="spinning" /> Chargement des
                      dossiers...
                    </div>
                  ) : (
                    <>
                      <select
                        id="dossier_pil"
                        value={selectedDossierId}
                        onChange={handleDossierChange}
                        className={`form-input ${
                          errors.dossierId ? "error" : ""
                        }`}
                        style={{
                          padding: "0.875rem 2.5rem 0.875rem 0.875rem",
                          fontSize: "1rem",
                          lineHeight: "1.6",
                          minHeight: "50px",
                        }}
                      >
                        <option value="">-- Sélectionner un dossier --</option>
                        {dossiersDisponibles.map((dossier) => (
                          <option key={dossier.id} value={dossier.id}>
                            {dossier.numero_dossier_pil} - {dossier.demandeur}
                          </option>
                        ))}
                      </select>
                      {dossiersDisponibles.length === 0 && !loadingDossiers && (
                        <p
                          style={{
                            color: "#ef4444",
                            fontSize: "0.875rem",
                            marginTop: "4px",
                          }}
                        >
                          ⚠️ Aucun dossier disponible
                        </p>
                      )}
                    </>
                  )}
                  {errors.dossierId && (
                    <span className="error-message">{errors.dossierId}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Section Requête Pourvoi */}
            {selectedDossierId && (
              <div className="form-section">
                <div className="section-header">
                  <FiCheckCircle className="section-icon required" />
                  <h3>Détails Requête Pourvoi</h3>
                  <span className="required-text">* Obligatoire</span>
                </div>

                <div className="form-grid">
                  {/* Date Dépôt Pourvoi */}
                  <div className="form-group">
                    <label htmlFor="date_depot_pourvoi">
                      Date de Dépôt Pourvoi <span className="required">*</span>
                    </label>
                    <input
                      type="date"
                      id="date_depot_pourvoi"
                      name="date_depot_pourvoi"
                      value={formData.date_depot_pourvoi}
                      onChange={handleChange}
                      className={`form-input ${
                        errors.date_depot_pourvoi ? "error" : ""
                      }`}
                      disabled={loading || !selectedDossierId}
                    />
                    {errors.date_depot_pourvoi && (
                      <span className="error-message">
                        {errors.date_depot_pourvoi}
                      </span>
                    )}
                  </div>

                  {/* Référence Auto-Générée */}
                  <div className="form-group">
                    <label htmlFor="ref_notification_pourvoi">
                      Référence Notification Pourvoi (Auto-Générée)
                    </label>
                    <div
                      className="form-input"
                      style={{
                        backgroundColor: "#f3f4f6",
                        color: "#6b7280",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <FiCheckCircle style={{ color: "#10b981" }} />
                      <span>
                        Sera générée à partir du numéro: REF-POURVOI-YYYY-XX
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "#6b7280",
                        marginTop: "4px",
                        fontStyle: "italic",
                      }}
                    >
                      Exemple: Si vous entrez "05", la référence générée sera
                      REF-POURVOI-2026-05
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Messages de validation globale */}
            {Object.keys(errors).length > 0 && selectedDossierId && (
              <div className="error-section">
                <p>
                  <FiAlertCircle /> Veuillez corriger les erreurs avant de
                  continuer
                </p>
              </div>
            )}

            {/* Info auxiliaire */}
            <div className="form-info">
              <FiCheckCircle className="info-icon" />
              <div className="info-content">
                <strong>Notes importantes :</strong>
                <ul>
                  <li>
                    Sélectionnez d'abord un dossier PIL disponible (sans requête
                    de pourvoi)
                  </li>
                  <li>
                    La date de dépôt est requise pour enregistrer la requête
                  </li>
                  <li>
                    La référence de notification sera générée automatiquement
                    par le système au format REF-POURVOI-YYYY-XX
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
              disabled={loading || loadingDossiers || !selectedDossierId}
            >
              <FiRotateCcw /> Réinitialiser
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onClose}
              disabled={loading || loadingDossiers}
            >
              <FiX /> Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || loadingDossiers || !selectedDossierId}
            >
              <FiSave /> {loading ? "Création en cours..." : "Créer Requête"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
