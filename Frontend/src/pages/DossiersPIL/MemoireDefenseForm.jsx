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
 * Composant MemoireDefenseForm - Formulaire d'ajout de mémoire défense
 * @param {Object} props - Props du composant
 * @param {boolean} props.isOpen - État d'ouverture du modal
 * @param {function} props.onClose - Callback pour fermer le modal
 * @param {function} props.onSuccess - Callback après succès
 * @param {Object} props.toast - Objet avec fonctions success et error (du parent)
 */
export default function MemoireDefenseForm({
  isOpen,
  onClose,
  onSuccess,
  toast = null,
}) {
  const [dossiersDisponibles, setDossiersDisponibles] = useState([]);
  const [selectedDossierId, setSelectedDossierId] = useState("");
  const [formData, setFormData] = useState({
    date_depot_defense: "",
    expediteur: "",
    ref_notification_defense: "",
  });

  const [loading, setLoading] = useState(false);
  const [loadingDossiers, setLoadingDossiers] = useState(false);
  const [loadingNextNumero, setLoadingNextNumero] = useState(false);
  const [errors, setErrors] = useState({});

  // Utiliser le hook global du provider si disponible, sinon utiliser le prop du parent
  const globalToast = useGlobalToast();
  const { success, error: showError } = toast || globalToast;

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

  // Générer le prochain numéro de référence au format REF-DEF-YYYY-XX
  const generateNextNumero = async () => {
    try {
      setLoadingNextNumero(true);

      // Récupérer TOUS les mémoires de défense en itérant sur toutes les pages
      let maxNumber = 0;
      let currentPage = 1;
      let hasMorePages = true;

      while (hasMorePages) {
        const response = await api.get(
          `/dossiers-pil?page=${currentPage}&per_page=100&type=defense`,
        );
        const dossiers = response.data.data || [];

        // Si moins de items que per_page, c'est la dernière page
        if (dossiers.length < 100) {
          hasMorePages = false;
        }

        // Extraire les numéros de la forme "REF-DEF-YYYY-XX" et trouver le plus grand
        dossiers.forEach((dossier) => {
          dossier.memoires_defense?.forEach((memoire) => {
            if (memoire.ref_notification_defense) {
              const match = memoire.ref_notification_defense.match(/-(\d+)$/);
              if (match) {
                const num = parseInt(match[1], 10);
                if (num > maxNumber) {
                  maxNumber = num;
                }
              }
            }
          });
        });

        currentPage++;
      }

      const nextNumber = maxNumber + 1;
      const currentYear = new Date().getFullYear();
      const formattedRef = `REF-DEF-${currentYear}-${String(nextNumber).padStart(2, "0")}`;

      console.log(
        `✅ Next reference: ${formattedRef} (max found: ${maxNumber})`,
      );
      return formattedRef;
    } catch (err) {
      console.error("❌ Erreur lors de la génération de la référence:", err);
      return "";
    } finally {
      setLoadingNextNumero(false);
    }
  };

  // Charger les dossiers sans mémoire défense
  const loadAvailableDossiers = useCallback(async () => {
    setLoadingDossiers(true);
    try {
      console.log(
        "📋 Chargement des dossiers disponibles sans mémoire défense...",
      );
      const response = await api.get(`/dossiers-pil?page=1&per_page=100`);
      // Filtrer côté frontend pour n'afficher que les dossiers sans memoires_defense
      const filteredDossiers = (response.data.data || []).filter(
        (dossier) =>
          !dossier.memoires_defense || dossier.memoires_defense.length === 0,
      );
      setDossiersDisponibles(filteredDossiers);
      console.log(
        `✅ ${filteredDossiers.length} dossier(s) disponible(s) (Total: ${response.data.data?.length || 0})`,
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

  const handleDossierChange = async (e) => {
    const dossierId = e.target.value;
    setSelectedDossierId(dossierId);

    // Réinitialiser les données du formulaire quand on change de dossier
    setFormData({
      date_depot_defense: "",
      expediteur: "",
      ref_notification_defense: "",
    });
    setErrors({});

    // Générer la prochaine référence quand un dossier est sélectionné
    if (dossierId) {
      const nextRef = await generateNextNumero();
      setFormData((prev) => ({
        ...prev,
        ref_notification_defense: nextRef,
      }));
    }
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
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[name];
          return newErrors;
        });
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
      console.log("📤 Envoi du mémoire défense...");
      const startTime = performance.now();

      const payload = {
        date_depot_defense: formData.date_depot_defense,
        expediteur: formData.expediteur,
        ref_notification_defense: formData.ref_notification_defense,
      };

      const response = await api.post(
        API_ROUTES.DOSSIERS_PIL.ADD_MEMOIRE_DEFENSE(selectedDossierId),
        payload,
      );

      const endTime = performance.now();
      const duration = (endTime - startTime).toFixed(2);

      console.log(
        `✅ Mémoire créé avec succès (${duration}ms):`,
        response.data?.data,
      );

      // Récupérer le dossier complet avec le nouveau mémoire
      const dossierResponse = await api.get(
        `/dossiers-pil/${selectedDossierId}`,
      );
      const completeDossier = dossierResponse.data?.data;

      success("✅ Mémoire défense créé avec succès !");
      handleReset();

      if (onSuccess) {
        // Passer le dossier complet avec le mémoire au callback
        onSuccess(completeDossier);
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

      console.error("❌ Erreur lors de la création du mémoire:", errorInfo);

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
            "Erreur lors de la création du mémoire défense",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      date_depot_defense: "",
      expediteur: "",
      ref_notification_defense: "",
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
            <h2>Nouveau Mémoire Défense</h2>
            <p className="form-subtitle">
              Ajouter un nouveau mémoire défense au dossier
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

            {/* Section Mémoire Défense */}
            {selectedDossierId && (
              <div className="form-section">
                <div className="section-header">
                  <FiCheckCircle className="section-icon required" />
                  <h3>Détails Mémoire Défense</h3>
                  <span className="required-text">* Obligatoire</span>
                </div>

                <div className="form-grid">
                  {/* Date Dépôt Mémoire Défense */}
                  <div className="form-group">
                    <label htmlFor="date_depot_defense">
                      Date de Dépôt Mémoire Défense{" "}
                      <span className="required">*</span>
                    </label>
                    <input
                      type="date"
                      id="date_depot_defense"
                      name="date_depot_defense"
                      value={formData.date_depot_defense}
                      onChange={handleChange}
                      className={`form-input ${
                        errors.date_depot_defense ? "error" : ""
                      }`}
                      disabled={loading || !selectedDossierId}
                    />
                    {errors.date_depot_defense && (
                      <span className="error-message">
                        {errors.date_depot_defense}
                      </span>
                    )}
                  </div>

                  {/* Expéditeur */}
                  <div className="form-group">
                    <label htmlFor="expediteur">
                      Expéditeur <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      id="expediteur"
                      name="expediteur"
                      value={formData.expediteur}
                      onChange={handleChange}
                      placeholder="Ex: Maître Dupont, Cabinet Juridique..."
                      className={`form-input ${
                        errors.expediteur ? "error" : ""
                      }`}
                      disabled={loading || !selectedDossierId}
                    />
                    {errors.expediteur && (
                      <span className="error-message">{errors.expediteur}</span>
                    )}
                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "#6b7280",
                        marginTop: "4px",
                        fontStyle: "italic",
                      }}
                    >
                      Nom de la personne ou autorité qui a produit le mémoire
                    </p>
                  </div>
                </div>

                {/* Référence Notification Défense (Auto-Générée) */}
                <div className="form-grid" style={{ marginTop: "20px" }}>
                  <div className="form-group">
                    <label htmlFor="ref_notification_defense">
                      Référence Notification Défense (Auto-Générée){" "}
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
                        {formData.ref_notification_defense ||
                          "Format: REF-DEF-YYYY-XX"}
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
                      Généré automatiquement au format:{" "}
                      <strong>REF-DEF-YYYY-XX</strong>
                      <br />
                      La séquence (XX) est basée sur le dernier numéro
                      enregistré dans la base (incrémentée automatiquement)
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
                    Sélectionnez d'abord un dossier PIL disponible (sans mémoire
                    défense)
                  </li>
                  <li>
                    La Référence Notification Défense est générée{" "}
                    <strong>automatiquement</strong> au format{" "}
                    <strong>REF-DEF-YYYY-XX</strong> (séquence auto-incrémentée)
                  </li>
                  <li>
                    La date de dépôt est requise pour enregistrer le mémoire
                  </li>
                  <li>
                    L'expéditeur (personne ou autorité ayant produit le mémoire)
                    est obligatoire
                  </li>
                  <li>
                    Tous les champs marqués avec <strong>*</strong> sont
                    obligatoires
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
              disabled={
                loading ||
                loadingDossiers ||
                loadingNextNumero ||
                !selectedDossierId
              }
            >
              <FiRotateCcw /> Réinitialiser
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onClose}
              disabled={loading || loadingDossiers || loadingNextNumero}
            >
              <FiX /> Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={
                loading ||
                loadingDossiers ||
                loadingNextNumero ||
                !selectedDossierId
              }
            >
              <FiSave /> {loading ? "Création en cours..." : "Créer Mémoire"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
