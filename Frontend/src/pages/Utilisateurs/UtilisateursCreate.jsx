import { useState } from "react";
import { useApi } from "../../hooks/useApi";
import { API_ROUTES } from "../../services/apiRoutes";
import "./UtilisateursForm.css";

/**
 * Formulaire pour créer un nouvel utilisateur
 */
export default function UtilisateursCreate() {
  const [formData, setFormData] = useState({
    nom: "",
    email: "",
    role: "Greffier",
    password: "",
    password_confirmation: "",
    url_photo_profile: "",
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const { loading, execute } = useApi(API_ROUTES.UTILISATEURS.CREATE, "post");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (formData.password !== formData.password_confirmation) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }

    try {
      await execute(formData);
      setSuccess("Utilisateur créé avec succès!");
      setTimeout(() => {
        window.location.href = "/utilisateurs";
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la création");
    }
  };

  return (
    <div className="form-container">
      <h2>Créer un Nouvel Utilisateur</h2>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit} className="utilisateur-form">
        <div className="form-group">
          <label htmlFor="nom">Nom d'utilisateur *</label>
          <input
            type="text"
            id="nom"
            name="nom"
            value={formData.nom}
            onChange={handleChange}
            placeholder="ex: jean_dupont"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="ex: jean@example.com"
          />
        </div>

        <div className="form-group">
          <label htmlFor="role">Rôle *</label>
          <select
            id="role"
            name="role"
            value={formData.role}
            onChange={handleChange}
            required
          >
            <option value="Greffier">Greffier</option>
            <option value="Greffier En Chef">Greffier En Chef</option>
            <option value="PPCS">PPCS</option>
            <option value="Rapporteur">Rapporteur</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="password">Mot de passe *</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Minimum 8 caractères"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password_confirmation">
            Confirmer le mot de passe *
          </label>
          <input
            type="password"
            id="password_confirmation"
            name="password_confirmation"
            value={formData.password_confirmation}
            onChange={handleChange}
            placeholder="Confirmez le mot de passe"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="url_photo_profile">URL Photo Profil</label>
          <input
            type="url"
            id="url_photo_profile"
            name="url_photo_profile"
            value={formData.url_photo_profile}
            onChange={handleChange}
            placeholder="https://example.com/photo.jpg"
          />
        </div>

        <div className="form-actions">
          <button type="submit" disabled={loading} className="btn-submit">
            {loading ? "Création en cours..." : "Créer l'utilisateur"}
          </button>
          <button
            type="button"
            onClick={() => (window.location.href = "/utilisateurs")}
            className="btn-cancel"
          >
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
}
