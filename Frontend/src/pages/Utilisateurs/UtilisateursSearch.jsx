import { useState, useEffect } from "react";
import { useApi } from "../../hooks/useApi";
import { API_ROUTES } from "../../services/apiRoutes";
import "./UtilisateursSearch.css";

/**
 * Recherche et filtrage avancés des utilisateurs
 */
export default function UtilisateursSearch() {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searched, setSearched] = useState(false);

  const { loading, execute } = useApi("", "get");

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearched(true);

    try {
      let url = API_ROUTES.UTILISATEURS.LIST;

      if (searchTerm) {
        url = `${API_ROUTES.UTILISATEURS.LIST}/search?query=${encodeURIComponent(searchTerm)}`;
      } else if (roleFilter) {
        url = `${API_ROUTES.UTILISATEURS.LIST}/role?role=${encodeURIComponent(roleFilter)}`;
      }

      const response = await execute();
      setSearchResults(response?.data || []);
    } catch (err) {
      console.error("Erreur de recherche:", err);
      setSearchResults([]);
    }
  };

  return (
    <div className="search-container">
      <h2>Recherche et Filtrage</h2>

      <form onSubmit={handleSearch} className="search-form">
        <div className="search-group">
          <input
            type="text"
            placeholder="Rechercher par nom..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-group">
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

        <button type="submit" disabled={loading} className="btn-search">
          {loading ? "⏳ Recherche..." : "🔍 Rechercher"}
        </button>
      </form>

      {searched && (
        <div className="results">
          {searchResults.length > 0 ? (
            <div className="results-table">
              <h3>Résultats de recherche ({searchResults.length})</h3>
              <table>
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Email</th>
                    <th>Rôle</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {searchResults.map((user) => (
                    <tr key={user.id}>
                      <td>{user.nom}</td>
                      <td>{user.email}</td>
                      <td>
                        <span
                          className={`badge badge-${user.role?.toLowerCase()}`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() =>
                            (window.location.href = `/utilisateurs/${user.id}`)
                          }
                          className="btn-view"
                        >
                          👁️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="no-results">Aucun résultat trouvé</div>
          )}
        </div>
      )}
    </div>
  );
}
