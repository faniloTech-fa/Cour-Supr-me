import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useApi } from "../../hooks/useApi";
import { API_ROUTES } from "../../services/apiRoutes";
import "./UtilisateursDetail.css";

/**
 * Détails d'un utilisateur
 */
export default function UtilisateursDetail() {
  const { id } = useParams();
  const {
    data: user,
    loading,
    error,
    execute,
  } = useApi(API_ROUTES.UTILISATEURS.GET(id), "get");

  useEffect(() => {
    execute();
  }, [id]);

  if (loading) return <div className="loading">Chargement...</div>;
  if (error) return <div className="error">Erreur: {error}</div>;
  if (!user) return <div className="error">Utilisateur non trouvé</div>;

  return (
    <div className="detail-container">
      <div className="detail-header">
        <h2>Détails de l'Utilisateur</h2>
        <button
          onClick={() => (window.location.href = "/utilisateurs")}
          className="btn-back"
        >
          ← Retour
        </button>
      </div>

      <div className="detail-card">
        {user.url_photo_profile && (
          <div className="profile-photo">
            <img src={user.url_photo_profile} alt={user.nom} />
          </div>
        )}

        <div className="detail-info">
          <div className="info-row">
            <label>Nom:</label>
            <span>{user.nom}</span>
          </div>

          <div className="info-row">
            <label>Email:</label>
            <span>{user.email}</span>
          </div>

          <div className="info-row">
            <label>Rôle:</label>
            <span className={`badge badge-${user.role?.toLowerCase()}`}>
              {user.role}
            </span>
          </div>

          <div className="info-row">
            <label>Créé le:</label>
            <span>{new Date(user.created_at).toLocaleDateString("fr-FR")}</span>
          </div>

          <div className="info-row">
            <label>Modifié le:</label>
            <span>{new Date(user.updated_at).toLocaleDateString("fr-FR")}</span>
          </div>
        </div>

        <div className="detail-actions">
          <button
            onClick={() => (window.location.href = `/utilisateurs/${id}/edit`)}
            className="btn-edit"
          >
            ✏️ Modifier
          </button>
          <button
            onClick={() => (window.location.href = "/utilisateurs")}
            className="btn-back-alt"
          >
            ← Retour
          </button>
        </div>
      </div>
    </div>
  );
}
