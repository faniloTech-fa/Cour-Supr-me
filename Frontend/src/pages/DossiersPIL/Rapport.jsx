import { useState, useEffect } from "react";
import { useApi } from "../../hooks/useApi";
import "./Rapport.css";
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiDownload,
  FiUser,
} from "react-icons/fi";

export default function Rapport() {
  const [rapports, setRapports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const api = useApi();

  useEffect(() => {
    fetchRapports();
  }, [currentPage]);

  const fetchRapports = async () => {
    setLoading(true);
    try {
      const response = await api.get(
        `/dossiers-pil?page=${currentPage}&per_page=10`,
      );
      setRapports(response.data.data || []);
    } catch (error) {
      console.error("Erreur lors du chargement des rapports:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rapport-container">
      <div className="rapport-header">
        <h1>Rapports</h1>
        <p className="subtitle">Gestion des rapports et expertises</p>
      </div>

      <div className="rapport-controls">
        <form className="search-form">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Rechercher un rapport..."
            className="search-input"
          />
          <button type="submit" className="search-btn">
            Rechercher
          </button>
        </form>

        <button className="btn btn-primary">
          <FiPlus /> Ajouter Rapport
        </button>
      </div>

      <div className="rapport-table-wrapper">
        {loading ? (
          <div className="loading">Chargement...</div>
        ) : rapports.length === 0 ? (
          <div className="empty-state">
            <p>Aucun rapport trouvé</p>
          </div>
        ) : (
          <table className="rapport-table">
            <thead>
              <tr>
                <th>Dossier</th>
                <th>Rapporteur</th>
                <th>Date Rapport</th>
                <th>Type</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rapports.map((rapport) => (
                <tr key={rapport.id}>
                  <td className="dossier-num">{rapport.numero}</td>
                  <td>
                    <div className="rapporteur-info">
                      <FiUser className="rapporteur-icon" />
                      {rapport.rapport?.rapporteur || "Non assigné"}
                    </div>
                  </td>
                  <td>
                    {rapport.rapport?.date_rapport
                      ? new Date(
                          rapport.rapport.date_rapport,
                        ).toLocaleDateString()
                      : "N/A"}
                  </td>
                  <td className="type-badge">
                    {rapport.rapport?.type || "Standard"}
                  </td>
                  <td>
                    <span
                      className={`badge badge-${rapport.rapport?.statut || "en_cours"}`}
                    >
                      {rapport.rapport?.statut || "En cours"}
                    </span>
                  </td>
                  <td className="actions">
                    <button className="action-btn view" title="Voir">
                      <FiEye />
                    </button>
                    <button className="action-btn download" title="Télécharger">
                      <FiDownload />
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
