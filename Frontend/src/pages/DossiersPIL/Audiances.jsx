import { useState, useEffect } from "react";
import { useApi } from "../../hooks/useApi";
import "./Audiances.css";
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiClock,
} from "react-icons/fi";

export default function Audiances() {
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

  const getStatusColor = (statut) => {
    const status = statut?.toLowerCase() || "";
    if (status.includes("planifiée") || status.includes("programmée"))
      return "planifiée";
    if (status.includes("en cours") || status.includes("encours"))
      return "en_cours";
    if (status.includes("terminée") || status.includes("terminee"))
      return "terminée";
    if (status.includes("reportée") || status.includes("reportee"))
      return "reportée";
    return "autre";
  };

  return (
    <div className="audiances-container">
      <div className="audiances-header">
        <h1>Audiances</h1>
        <p className="subtitle">
          Gestion des audiances et des sessions de jugement
        </p>
      </div>

      <div className="audiances-controls">
        <form className="search-form">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Rechercher une audiance..."
            className="search-input"
          />
          <button type="submit" className="search-btn">
            Rechercher
          </button>
        </form>

        <button className="btn btn-primary">
          <FiPlus /> Planifier Audiance
        </button>
      </div>

      <div className="audiances-table-wrapper">
        {loading ? (
          <div className="loading">Chargement...</div>
        ) : dossiers.length === 0 ? (
          <div className="empty-state">
            <p>Aucune audiance trouvée</p>
          </div>
        ) : (
          <table className="audiances-table">
            <thead>
              <tr>
                <th>Dossier</th>
                <th>Demandeur</th>
                <th>Date Audiance</th>
                <th>Heure</th>
                <th>Lieu</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {dossiers.map((dossier) => (
                <tr key={dossier.id}>
                  <td className="dossier-num">{dossier.numero}</td>
                  <td className="demandeur">{dossier.demandeur || "N/A"}</td>
                  <td className="date-audiance">
                    {dossier.audiance?.date_audiance
                      ? new Date(
                          dossier.audiance.date_audiance,
                        ).toLocaleDateString()
                      : "Non planifiée"}
                  </td>
                  <td className="heure-audiance">
                    {dossier.audiance?.heure ? (
                      <div className="heure-badge">
                        <FiClock /> {dossier.audiance.heure}
                      </div>
                    ) : (
                      "N/A"
                    )}
                  </td>
                  <td className="lieu">{dossier.audiance?.lieu || "N/A"}</td>
                  <td>
                    <span
                      className={`badge badge-${getStatusColor(dossier.audiance?.statut)}`}
                    >
                      {dossier.audiance?.statut || "Non planifiée"}
                    </span>
                  </td>
                  <td className="actions">
                    <button className="action-btn view" title="Voir">
                      <FiEye />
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
