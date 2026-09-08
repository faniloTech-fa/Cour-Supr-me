import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useApi } from "../../hooks/useApi";
import { API_ROUTES } from "../../services/apiRoutes";
import "./UtilisateursForm.css";

/**
 * Formulaire pour modifier un utilisateur existant
 */
export default function UtilisateursEdit() {
  const { id } = useParams();
  const [formData, setFormData] = useState({
    nom: "",
    email: "",
    role: "Greffier",
    url_photo_profile: "",
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const {
    data: user,
    loading: loadingUser,
    execute: fetchUser,
  } = useApi(API_ROUTES.UTILISATEURS.GET(id), "get");
  const { loading: loadingUpdate, execute: updateUser } = useApi(
    API_ROUTES.UTILISATEURS.UPDATE(id),
    "put",
  );

  useEffect(() => {
    fetchUser();
  }, [id]);

  useEffect(() => {
    if (user) {
      setFormData({
        nom: user.nom || "",
        email: user.email || "",
        role: user.role || "Greffier",
        url_photo_profile: user.url_photo_profile || "",
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      await updateUser(formData);
      setSuccess("Utilisateur modifié avec succès!");
      setTimeout(() => {
        window.location.href = "/utilisateurs";
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la modification");
    }
  };

  if (loadingUser)
    return <div className="loading">Chargement des données...</div>;

  return (
    <div className="form-container">
      <h2>Modifier l'Utilisateur</h2>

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
          <label htmlFor="url_photo_profile">URL Photo Profil</label>
          <input
            type="url"
            id="url_photo_profile"
            name="url_photo_profile"
            value={formData.url_photo_profile}
            onChange={handleChange}
          />
        </div>

        <div className="form-actions">
          <button type="submit" disabled={loadingUpdate} className="btn-submit">
            {loadingUpdate ? "Modification en cours..." : "Sauvegarder"}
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
