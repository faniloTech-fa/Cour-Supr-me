import { useState, useEffect } from "react";
import { useApi } from "../../hooks/useApi";
import "./DossiersConnexes.css";
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiLink2,
} from "react-icons/fi";

export default function DossiersConnexes() {
  const [dossiers, setDossiers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const api = useApi();

  useEffect(() => {
    fetchDossiers();
  }, [currentPage]);

  const fetchDossiers = async () => {
    setLoading(true);
    try {
      const response = await api.get(
        `/dossiers-pil?page=${currentPage}&per_page=10`,
      );
      setDossiers(response.data.data || []);
    } catch (error) {
      console.error("Erreur lors du chargement des dossiers:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dossiers-connexes-container">
      <div className="connexes-header">
        <h1>Dossiers Connexes</h1>
        <p className="subtitle">
          Gestion des dossiers liés et connexes aux dossiers principaux
        </p>
      </div>

      <div className="connexes-controls">
        <form className="search-form">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Rechercher un dossier connexe..."
            className="search-input"
          />
          <button type="submit" className="search-btn">
            Rechercher
          </button>
        </form>

        <button className="btn btn-primary">
          <FiPlus /> Ajouter Connexion
        </button>
      </div>

      <div className="connexes-table-wrapper">
        {loading ? (
          <div className="loading">Chargement...</div>
        ) : dossiers.length === 0 ? (
          <div className="empty-state">
            <p>Aucun dossier connexe trouvé</p>
          </div>
        ) : (
          <table className="connexes-table">
            <thead>
              <tr>
                <th>Dossier Principal</th>
                <th>Dossier Connexe</th>
                <th>Type Lien</th>
                <th>Date Liaison</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {dossiers.map((dossier) => (
                <tr key={dossier.id}>
                  <td className="dossier-num">{dossier.numero}</td>
                  <td className="dossier-connexe">
                    {dossier.dossierConnexe?.numero_connexe || "N/A"}
                  </td>
                  <td className="type-lien">
                    {dossier.dossierConnexe?.type || "Standard"}
                  </td>
                  <td>
                    {dossier.dossierConnexe?.date_liaison
                      ? new Date(
                          dossier.dossierConnexe.date_liaison,
                        ).toLocaleDateString()
                      : "N/A"}
                  </td>
                  <td>
                    <span
                      className={`badge badge-${dossier.dossierConnexe?.statut || "actif"}`}
                    >
                      {dossier.dossierConnexe?.statut || "Actif"}
                    </span>
                  </td>
                  <td className="actions">
                    <button className="action-btn view" title="Voir">
                      <FiEye />
                    </button>
                    <button className="action-btn link" title="Consulter">
                      <FiLink2 />
                    </button>
                    <button className="action-btn edit" title="Modifier">
                      <FiEdit2 />
                    </button>
                    <button className="action-btn delete" title="Supprimer">
                      <FiTrash2 />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="pagination">
        <button
          className="btn btn-sm"
          disabled={currentPage === 1}
          onClick={() => setCurrentPage(currentPage - 1)}
        >
          Précédent
        </button>
        <span className="page-info">Page {currentPage}</span>
        <button
          className="btn btn-sm"
          onClick={() => setCurrentPage(currentPage + 1)}
        >
          Suivant
        </button>
      </div>
    </div>
  );
}
