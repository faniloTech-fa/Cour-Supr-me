import { useState, useEffect } from "react";
import { useApi } from "../../hooks/useApi";
import { API_ROUTES } from "../../services/apiRoutes";
import "./UtilisateursList.css";

/**
 * Liste complète des utilisateurs avec actions CRUD
 */
export default function UtilisateursList() {
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const {
    data: utilisateurs,
    loading,
    error,
    execute,
  } = useApi(`${API_ROUTES.UTILISATEURS.LIST}?page=${page}&per_page=10`, "get");

  useEffect(() => {
    execute();
  }, [page]);

  const handleDelete = async (id) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cet utilisateur?")) {
      try {
        await execute({
          method: "delete",
          url: API_ROUTES.UTILISATEURS.DELETE(id),
        });
        alert("Utilisateur supprimé avec succès");
        execute(); // Recharger la liste
      } catch (err) {
        alert("Erreur lors de la suppression");
      }
    }
  };

  if (loading)
    return <div className="loading">Chargement des utilisateurs...</div>;
  if (error) return <div className="error">Erreur: {error}</div>;

  return (
    <div className="utilisateurs-container">
      <h2>Gestion des Utilisateurs</h2>

      <div className="utilisateurs-controls">
        <button
          className="btn-new"
          onClick={() => (window.location.href = "/utilisateurs/create")}
        >
          ➕ Créer Utilisateur
        </button>

        <div className="search-filter">
          <input
            type="text"
            placeholder="Rechercher par nom..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="role-select"
          >
            <option value="">Tous les rôles</option>
            <option value="Greffier">Greffier</option>
            <option value="Greffier En Chef">Greffier En Chef</option>
            <option value="PPCS">PPCS</option>
            <option value="Rapporteur">Rapporteur</option>
          </select>
        </div>
      </div>

      <div className="utilisateurs-list">
        {utilisateurs?.data?.length > 0 ? (
          <table className="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nom</th>
                <th>Email</th>
                <th>Rôle</th>
                <th>Créé le</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {utilisateurs.data.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.nom}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`badge badge-${user.role?.toLowerCase()}`}>
                      {user.role}
                    </span>
                  </td>
                  <td>
                    {new Date(user.created_at).toLocaleDateString("fr-FR")}
                  </td>
                  <td>
                    <button
                      className="btn-view"
                      onClick={() =>
                        (window.location.href = `/utilisateurs/${user.id}`)
                      }
                    >
                      👁️
                    </button>
                    <button
                      className="btn-edit"
                      onClick={() =>
                        (window.location.href = `/utilisateurs/${user.id}/edit`)
                      }
                    >
                      ✏️
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(user.id)}
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Aucun utilisateur trouvé.</p>
        )}
      </div>

      {utilisateurs?.links && (
        <div className="pagination">
          {utilisateurs.links.map((link, index) => (
            <button
              key={index}
              className={`btn-page ${link.active ? "active" : ""}`}
              onClick={() =>
                setPage(
                  parseInt(new URL(link.url).searchParams.get("page")) || 1,
                )
              }
              dangerouslySetInnerHTML={{ __html: link.label }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
