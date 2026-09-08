import { useState, useCallback, useEffect } from "react";
import api from "../../services/api";
import { useToast } from "../../components/Toast/Toast";
import { API_ROUTES } from "../../services/apiRoutes";
import {
  FiX,
  FiSave,
  FiRotateCcw,
  FiAlertCircle,
  FiCheckCircle,
} from "react-icons/fi";
import "./DossiersPILEditForm.css";

export default function DossiersPILEditForm({
  isOpen,
  dossier,
  onClose,
  onSuccess,
}) {
  const [formData, setFormData] = useState({
    numero_dossier_pil: "",
    numero: "",
    annee: "",
    demandeur: "",
    nom_defendeurs: "",
    domicile_defendeurs: "",
    decision_attaquee: "",
    juridiction_provenance: "",
    observation: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalNumero, setOriginalNumero] = useState("");
  const { success, error: showError } = useToast();

  const requiredFields = [
    "numero",
    "annee",
    "demandeur",
    "nom_defendeurs",
    "domicile_defendeurs",
    "decision_attaquee",
    "juridiction_provenance",
  ];

  // Initialize form when dossier opens
  useEffect(() => {
    if (dossier && isOpen) {
      console.log("Initializing form with dossier:", dossier);
      
      // Parse numero from format EITHER "PIL-YYYY-XXX" OR "XX/YY-PIL"
      let numero = "";
      let annee = "";
      
      const numDossier = dossier.numero_dossier_pil;
      
      // Check if format is "PIL-YYYY-XXX" (legacy format)
      if (numDossier.startsWith("PIL-")) {
        const parts = numDossier.split("-");
        if (parts.length >= 3) {
          const fullYear = parts[1]; // YYYY (e.g., "2026")
          annee = fullYear.slice(-2); // Take last 2 digits (e.g., "26")
          numero = parts[2]; // XXX (e.g., "002", "100", "1026")
          // Keep all digits of numero, minimum 2 digits
          if (numero.length < 2) {
            numero = numero.padStart(2, '0');
          }
        }
      } else {
        // Format is "XX/YY-PIL" or "XXX/YY-PIL" or "XXXX/YY-PIL"
        const numeroParts = numDossier.split("/");
        numero = numeroParts[0] || "";
        const anneeParts = numeroParts[1]?.split("-") || [];
        annee = anneeParts[0] || "";
      }

      console.log("Parsed numero:", numero, "annee:", annee);
      
      // Ensure final numero_dossier_pil is in correct format XX/YY-PIL (or XXX/YY-PIL, XXXX/YY-PIL, etc.)
      const finalNumero = numero && annee ? `${numero}/${annee}-PIL` : numDossier;

      setFormData({
        numero_dossier_pil: finalNumero,
        numero: numero,
        annee: annee,
        demandeur: dossier.demandeur || "",
        nom_defendeurs: dossier.nom_defendeurs || "",
        domicile_defendeurs: dossier.domicile_defendeurs || "",
        decision_attaquee: dossier.decision_attaquee || "",
        juridiction_provenance: dossier.juridiction_provenance || "",
        observation: dossier.observation || "",
      });
      setOriginalNumero(finalNumero);
      setErrors({});
    }
  }, [dossier, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    console.log("Changed field:", name, "=", value);

    setFormData((prev) => {
      const newData = { ...prev, [name]: value };

      // Auto-update numero_dossier_pil when numero or annee changes
      if (name === "numero" || name === "annee") {
        const numero = name === "numero" ? value : prev.numero;
        const annee = name === "annee" ? value : prev.annee;
        if (numero && annee) {
          // Ensure minimum 2 digits for numero
          const paddedNumero = numero.length < 2 ? numero.padStart(2, '0') : numero;
          newData.numero_dossier_pil = paddedNumero + "/" + annee + "-PIL";
        }
      }

      return newData;
    });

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
        newErrors[field] = field + " is required";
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
      showError("Please fill all required fields");
      return;
    }

    setLoading(true);

    try {
      console.log("Submitting form data:", formData);

      const updateData = {
        numero_dossier_pil: formData.numero_dossier_pil,
        demandeur: formData.demandeur.trim(),
        nom_defendeurs: formData.nom_defendeurs.trim(),
        domicile_defendeurs: formData.domicile_defendeurs.trim(),
        decision_attaquee: formData.decision_attaquee.trim(),
        juridiction_provenance: formData.juridiction_provenance.trim(),
        observation: formData.observation?.trim() || "",
      };

      const response = await api.put(
        API_ROUTES.DOSSIERS_PIL.UPDATE(dossier.id),
        updateData,
      );

      console.log("Update successful:", response.data);
      success("Dossier updated successfully");

      if (onSuccess) {
        onSuccess(response.data?.data);
      }

      setTimeout(() => onClose(), 1500);
    } catch (err) {
      console.error("Error updating dossier:", err);
      showError(err.response?.data?.message || "Error updating dossier");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (dossier) {
      // Parse numero from format EITHER "PIL-YYYY-XXX" OR "XX/YY-PIL"
      let numero = "";
      let annee = "";
      
      const numDossier = dossier.numero_dossier_pil;
      
      // Check if format is "PIL-YYYY-XXX" (legacy format)
      if (numDossier.startsWith("PIL-")) {
        const parts = numDossier.split("-");
        if (parts.length >= 3) {
          const fullYear = parts[1]; // YYYY (e.g., "2026")
          annee = fullYear.slice(-2); // Take last 2 digits (e.g., "26")
          numero = parts[2]; // XXX (e.g., "002", "100", "1026")
          // Keep all digits of numero, minimum 2 digits
          if (numero.length < 2) {
            numero = numero.padStart(2, '0');
          }
        }
      } else {
        // Format is "XX/YY-PIL" or "XXX/YY-PIL" or "XXXX/YY-PIL"
        const numeroParts = numDossier.split("/");
        numero = numeroParts[0] || "";
        const anneeParts = numeroParts[1]?.split("-") || [];
        annee = anneeParts[0] || "";
      }

      // Ensure final numero_dossier_pil is in correct format XX/YY-PIL (or more digits)
      const finalNumero = numero && annee ? `${numero}/${annee}-PIL` : numDossier;

      setFormData({
        numero_dossier_pil: finalNumero,
        numero: numero,
        annee: annee,
        demandeur: dossier.demandeur || "",
        nom_defendeurs: dossier.nom_defendeurs || "",
        domicile_defendeurs: dossier.domicile_defendeurs || "",
        decision_attaquee: dossier.decision_attaquee || "",
        juridiction_provenance: dossier.juridiction_provenance || "",
        observation: dossier.observation || "",
      });
      setOriginalNumero(finalNumero);
      setErrors({});
    }
  };

  if (!isOpen || !dossier) return null;

  return (
    <div className="dossiers-pil-edit-form-overlay" onClick={onClose}>
      <div
        className="dossiers-pil-edit-form-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dossiers-pil-edit-form-header">
          <div className="edit-form-header-content">
            <h2>Modifier Dossier PIL</h2>
            <p className="edit-form-subtitle">
              Modifiez les informations du dossier PIL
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
            {/* Numero Dossier PIL Section */}
            <div className="form-section">
              <div className="section-header">
                <FiAlertCircle className="section-icon required" />
                <h3>Numero Dossier PIL</h3>
              </div>

              <div className="form-grid numero-grid">
                <div className="form-group">
                  <label htmlFor="numero">
                    Numero <span className="required">*</span>
                  </label>
                  <input
                    id="numero"
                    type="text"
                    name="numero"
                    value={formData.numero}
                    onChange={handleChange}
                    placeholder="Ex: 001"
                    className={errors.numero ? "form-input error" : "form-input"}
                    maxLength="10"
                  />
                  {errors.numero && (
                    <span className="error-message">{errors.numero}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="annee">
                    Annee <span className="required">*</span>
                  </label>
                  <input
                    id="annee"
                    type="text"
                    name="annee"
                    value={formData.annee}
                    onChange={handleChange}
                    placeholder="Ex: 26"
                    className={errors.annee ? "form-input error" : "form-input"}
                    maxLength="2"
                  />
                  {errors.annee && (
                    <span className="error-message">{errors.annee}</span>
                  )}
                </div>

                <div className="form-group preview">
                  <label>Format Final</label>
                  <div className="numero-preview">
                    {formData.numero_dossier_pil || "XX/YY-PIL"}
                  </div>
                </div>
              </div>
            </div>

            {/* Main Information Section */}
            <div className="form-section">
              <div className="section-header">
                <FiCheckCircle className="section-icon required" />
                <h3>Informations Principales</h3>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="demandeur">
                    Demandeur <span className="required">*</span>
                  </label>
                  <input
                    id="demandeur"
                    type="text"
                    name="demandeur"
                    value={formData.demandeur}
                    onChange={handleChange}
                    placeholder="Nom complet du demandeur"
                    className={
                      errors.demandeur ? "form-input error" : "form-input"
                    }
                  />
                  {errors.demandeur && (
                    <span className="error-message">{errors.demandeur}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="nom_defendeurs">
                    Nom Defendeurs <span className="required">*</span>
                  </label>
                  <input
                    id="nom_defendeurs"
                    type="text"
                    name="nom_defendeurs"
                    value={formData.nom_defendeurs}
                    onChange={handleChange}
                    placeholder="Noms des defendeurs"
                    className={
                      errors.nom_defendeurs ? "form-input error" : "form-input"
                    }
                  />
                  {errors.nom_defendeurs && (
                    <span className="error-message">
                      {errors.nom_defendeurs}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="domicile_defendeurs">
                    Domicile Defendeurs <span className="required">*</span>
                  </label>
                  <input
                    id="domicile_defendeurs"
                    type="text"
                    name="domicile_defendeurs"
                    value={formData.domicile_defendeurs}
                    onChange={handleChange}
                    placeholder="Adresse complète du domicile"
                    className={
                      errors.domicile_defendeurs
                        ? "form-input error"
                        : "form-input"
                    }
                  />
                  {errors.domicile_defendeurs && (
                    <span className="error-message">
                      {errors.domicile_defendeurs}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="decision_attaquee">
                    Decision Attaquee <span className="required">*</span>
                  </label>
                  <textarea
                    id="decision_attaquee"
                    name="decision_attaquee"
                    value={formData.decision_attaquee}
                    onChange={handleChange}
                    placeholder="Détails de la décision attaquée..."
                    className={
                      errors.decision_attaquee
                        ? "form-textarea error"
                        : "form-textarea"
                    }
                    rows="3"
                  />
                  {errors.decision_attaquee && (
                    <span className="error-message">
                      {errors.decision_attaquee}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="juridiction_provenance">
                    Juridiction Provenance <span className="required">*</span>
                  </label>
                  <input
                    id="juridiction_provenance"
                    type="text"
                    name="juridiction_provenance"
                    value={formData.juridiction_provenance}
                    onChange={handleChange}
                    placeholder="Ex: Cour d'Appel de Tananarive"
                    className={
                      errors.juridiction_provenance
                        ? "form-input error"
                        : "form-input"
                    }
                  />
                  {errors.juridiction_provenance && (
                    <span className="error-message">
                      {errors.juridiction_provenance}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Additional Information Section */}
            <div className="form-section">
              <div className="section-header">
                <FiCheckCircle className="section-icon" />
                <h3>Informations Complementaires</h3>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="observation">Observation (optionnel)</label>
                  <textarea
                    id="observation"
                    name="observation"
                    value={formData.observation}
                    onChange={handleChange}
                    placeholder="Observations générales..."
                    className="form-textarea"
                    rows="3"
                  />
                </div>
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
              <FiRotateCcw /> Reinitialize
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
              <FiSave /> {loading ? "Mise a jour en cours..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
