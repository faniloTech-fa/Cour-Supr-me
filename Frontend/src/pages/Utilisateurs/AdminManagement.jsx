import { useEffect } from "react";
import api from "../../services/api";
import { useApi } from "../../hooks/useApi";
import { API_ROUTES } from "../../services/apiRoutes";
import "./AdminManagement.css";

/**
 * Gestion des droits administrateur
 */
export default function AdminManagement() {
  const {
    data: admins,
    loading,
    execute: fetchAdmins,
  } = useApi(API_ROUTES.UTILISATEURS.ADMINS, "get");

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handlePromoteToAdmin = async (userId) => {
    if (
      window.confirm(
        "Etes-vous sur de vouloir promouvoir cet utilisateur en admin?",
      )
    ) {
      try {
        await api.post(API_ROUTES.UTILISATEURS.PROMOTE(userId));
        alert("Utilisateur promu en administrateur");
        fetchAdmins();
      } catch (err) {
        alert("Erreur lors de la promotion");
      }
    }
  };

  const handleRemoveAdmin = async (userId) => {
    if (window.confirm("Etes-vous sur de vouloir retirer les droits admin?")) {
      try {
        await api.post(API_ROUTES.UTILISATEURS.REMOVE_ADMIN(userId));
        alert("Droits admin retires");
        fetchAdmins();
      } catch (err) {
        alert("Erreur lors du retrait des droits");
      }
    }
  };

  if (loading) return <div className="loading">Chargement...</div>;

  return (
    <div className="admin-container">
      <h2>Gestion des Administrateurs</h2>

      <div className="admin-list">
        {admins?.data?.length > 0 ? (
          <table className="admins-table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Email</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {admins.data.map((admin) => (
                <tr key={admin.id}>
                  <td>{admin.nom}</td>
                  <td>{admin.email}</td>
                  <td>
                    <span
                      className={`badge badge-${admin.role?.toLowerCase()}`}
                    >
                      {admin.role}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => handleRemoveAdmin(admin.id)}
                      className="btn-remove-admin"
                    >
                      Retirer Admin
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Aucun administrateur trouve.</p>
        )}
      </div>

      <div className="promote-section">
        <h3>Promouvoir un Utilisateur</h3>
        <p>
          Utilisez la liste des utilisateurs pour selectionner et promouvoir
        </p>
        <button
          onClick={() => (window.location.href = "/utilisateurs")}
          className="btn-select-user"
        >
          Aller a la Liste des Utilisateurs
        </button>
      </div>
    </div>
  );
}
