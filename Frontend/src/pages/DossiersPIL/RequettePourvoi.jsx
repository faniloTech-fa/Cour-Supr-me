import { useState, useEffect, useCallback } from "react";
import { useGlobalToast } from "../../components/Toast/Toast";
import api from "../../services/api";
import { API_ROUTES } from "../../services/apiRoutes";
import RequettePourvoiForm from "./RequettePourvoiForm";
import RequettePourvoiEditForm from "./RequettePourvoiEditForm";
import "../DossiersPIL/DossiersPILList.css"; // Réutiliser le même CSS
import {
  FiSearch,
  FiRefreshCw,
  FiDownload,
  FiFilter,
  FiX,
  FiChevronRight,
  FiChevronLeft,
  FiChevronsLeft,
  FiChevronsRight,
  FiMoreVertical,
  FiEye,
  FiEdit2,
  FiTrash2,
  FiFileText,
  FiHash,
  FiUser,
  FiCalendar,
  FiCheckCircle,
  FiAlertCircle,
  FiPlus,
} from "react-icons/fi";
import jsPDF from "jspdf";

const STATUS = {
  ENROLLE: "enrolle",
  NOT_ENROLLE: "not_enrolle",
};

const STATUS_CONFIG = {
  [STATUS.ENROLLE]: {
    label: "Enrôlé",
    color: "#10b981",
    bg: "#d1fae5",
    icon: <FiCheckCircle />,
  },
  [STATUS.NOT_ENROLLE]: {
    label: "Non Enrôlé",
    color: "#f59e0b",
    bg: "#fef3c7",
    icon: <FiAlertCircle />,
  },
};

export default function RequettePourvoi() {
  const [dossiers, setDossiers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedDossier, setSelectedDossier] = useState(null);
  const [showActionsMenu, setShowActionsMenu] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingPourvoi, setEditingPourvoi] = useState(null);
  const [filters, setFilters] = useState({
    status: "",
    created_at: "",
    date_depot_pourvoi: "",
  });

  const { success, error } = useGlobalToast();

  // Charger tous les dossiers au montage
  const fetchDossiers = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        // Charger seulement les dossiers avec requête de pourvoi (type=pourvoi)
        const response = await api.get(
          `/dossiers-pil?page=${page}&per_page=20&type=pourvoi`,
        );
        // Les dossiers sont déjà filtrés par le backend
        setDossiers(response.data.data || []);
        setCurrentPage(1); // Réinitialiser à la page 1 après rechargement
        console.log(
          `✅ ${response.data.data?.length || 0} requette(s) pourvoi chargée(s)`,
        );
      } catch (err) {
        console.error("Erreur lors du chargement:", err);
        error(
          "Erreur lors du chargement des requêtes - Vérifiez que le backend est lancé",
        );
      } finally {
        setLoading(false);
      }
    },
    [error],
  );

  useEffect(() => {
    fetchDossiers(1); // Charger à la page 1 au montage
  }, [fetchDossiers]);

  // Réinitialiser à la page 1 si recherche/filtres changent
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filters]);

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  const handleDelete = async (dossierId) => {
    if (
      !window.confirm(
        "Êtes-vous sûr de vouloir supprimer cette requête de pourvoi ?",
      )
    )
      return;

    try {
      await api.delete(
        API_ROUTES.DOSSIERS_PIL.DELETE_REQUETTE_POURVOI(dossierId),
      );

      // Ajouter un petit délai pour laisser le backend invalider son cache
      setTimeout(() => {
        // Réinitialiser les filtres et recherche après suppression
        setSearchTerm("");
        setFilters({
          status: "",
          created_at: "",
          date_depot_pourvoi: "",
        });
        setCurrentPage(1);
        setShowActionsMenu(null);

        // Recharger les dossiers pour refléter la suppression
        fetchDossiers();
        success("Requête de pourvoi supprimée avec succès");
        console.log(
          "✅ Données mises à jour automatiquement après suppression (avec délai)",
        );
      }, 300);
      console.log("✅ Données mises à jour automatiquement après suppression");
    } catch (err) {
      console.error("Erreur lors de la suppression:", err);
      error("Erreur lors de la suppression de la requête de pourvoi");
    }
  };

  const cleanData = (text) => {
    if (!text) return "";
    return text
      .replace(/[^\w\s\-().,'\/àâäéèêëïîôöùûüœæÀÂÄÉÈÊËÏÎÔÖÙÛÜŒÆ]/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  };

  // Fonction pour vérifier si un dossier a une requête de pourvoi valide
  const hasValidPourvoi = (dossier) => {
    return (
      dossier.requettePourvoi &&
      typeof dossier.requettePourvoi === "object" &&
      (dossier.requettePourvoi.id ||
        dossier.requettePourvoi.date_depot_pourvoi ||
        dossier.requettePourvoi.ref_notification_pourvoi)
    );
  };

  // Fonction de filtrage
  const getFilteredDossiers = () => {
    // ✅ Filtrer seulement les dossiers avec une requête de pourvoi valide
    let filtered = dossiers.filter(hasValidPourvoi);

    // Filtre recherche
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(
        (d) =>
          (d.numero_dossier_pil || "").toLowerCase().includes(searchLower) ||
          (d.demandeur || "").toLowerCase().includes(searchLower),
      );
    }

    // Filtre date création
    if (filters.created_at) {
      filtered = filtered.filter(
        (d) =>
          d.created_at &&
          new Date(d.created_at).toLocaleDateString("fr-CA") ===
            filters.created_at,
      );
    }

    // Filtre date dépôt pourvoi
    if (filters.date_depot_pourvoi) {
      filtered = filtered.filter(
        (d) =>
          d.requettePourvoi?.date_depot_pourvoi &&
          new Date(d.requettePourvoi.date_depot_pourvoi).toLocaleDateString(
            "fr-CA",
          ) === filters.date_depot_pourvoi,
      );
    }

    // Filtre statut enrôlement
    if (filters.status) {
      filtered = filtered.filter((d) => {
        if (filters.status === "enrolle") {
          return d.est_enroller === 1 || d.est_enroller === true;
        } else if (filters.status === "not_enrolle") {
          return d.est_enroller === 0 || d.est_enroller === false;
        }
        return true;
      });
    }

    // Pagination locale
    const dossiersByPage = 4;
    const startIndex = (currentPage - 1) * dossiersByPage;
    const endIndex = startIndex + dossiersByPage;
    const paginatedFiltered = filtered.slice(startIndex, endIndex);

    const newTotalPages = Math.ceil(filtered.length / dossiersByPage) || 1;
    const newTotalItems = filtered.length;

    if (newTotalPages !== totalPages) setTotalPages(newTotalPages);
    if (newTotalItems !== totalItems) setTotalItems(newTotalItems);

    return paginatedFiltered;
  };

  const handleExport = () => {
    try {
      const doc = new jsPDF("l", "mm", "a4");
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginLeft = 10;
      const marginRight = 10;
      const tableWidth = pageWidth - marginLeft - marginRight;
      let yPosition = 12;

      const black = [0, 0, 0];
      const white = [255, 255, 255];

      // Header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(black[0], black[1], black[2]);
      doc.text(
        "RAPPORT D'EXPORTATION - REQUÊTES DE POURVOI",
        pageWidth / 2,
        yPosition,
        {
          align: "center",
        },
      );
      yPosition += 7;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(black[0], black[1], black[2]);
      doc.text(
        `Généré le ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR")}`,
        pageWidth / 2,
        yPosition,
        { align: "center" },
      );
      yPosition += 6;

      // Filtrer les dossiers pour l'export
      let filteredForExport = dossiers;
      if (searchTerm.trim()) {
        const searchLower = searchTerm.toLowerCase().trim();
        filteredForExport = filteredForExport.filter(
          (d) =>
            (d.numero_dossier_pil || "").toLowerCase().includes(searchLower) ||
            (d.demandeur || "").toLowerCase().includes(searchLower),
        );
      }
      if (filters.created_at) {
        filteredForExport = filteredForExport.filter(
          (d) =>
            d.created_at &&
            new Date(d.created_at).toLocaleDateString("fr-CA") ===
              filters.created_at,
        );
      }
      if (filters.date_depot_pourvoi) {
        filteredForExport = filteredForExport.filter(
          (d) =>
            d.requettePourvoi?.date_depot_pourvoi &&
            new Date(d.requettePourvoi.date_depot_pourvoi).toLocaleDateString(
              "fr-CA",
            ) === filters.date_depot_pourvoi,
        );
      }

      // Statistiques
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(black[0], black[1], black[2]);
      doc.text(
        `STATISTIQUES: Total ${filteredForExport.length} requête(s)`,
        marginLeft,
        yPosition,
      );
      yPosition += 5;

      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.3);
      doc.line(marginLeft, yPosition, pageWidth - marginRight, yPosition);
      yPosition += 4;

      // Tableau
      const colWidth = {
        num: tableWidth * 0.12,
        demandeur: tableWidth * 0.18,
        defendeurs: tableWidth * 0.18,
        datePourvoi: tableWidth * 0.18,
        refNotif: tableWidth * 0.22,
        statut: tableWidth * 0.12,
      };

      const headerY = yPosition;
      const headers = [
        "N° Dossier",
        "Demandeur",
        "Défendeurs",
        "Date Dépôt",
        "Réf Notification Pourvoi",
        "Statut",
      ];

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(black[0], black[1], black[2]);

      let xPos = marginLeft;
      const colWidths = [
        colWidth.num,
        colWidth.demandeur,
        colWidth.defendeurs,
        colWidth.datePourvoi,
        colWidth.refNotif,
        colWidth.statut,
      ];

      colWidths.forEach((colW, idx) => {
        doc.setFillColor(white[0], white[1], white[2]);
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.3);
        doc.rect(xPos, headerY, colW, 6, "FD");
        doc.setTextColor(black[0], black[1], black[2]);
        doc.text(headers[idx], xPos + 1, headerY + 4.5, { maxWidth: colW - 2 });
        xPos += colW;
      });

      yPosition = headerY + 6;

      // Données
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);

      filteredForExport.forEach((dossier) => {
        const rowHeight = 5;

        if (yPosition + rowHeight > pageHeight - 10) {
          yPosition = 15;
          doc.addPage();

          doc.setFont("helvetica", "bold");
          doc.setFontSize(7);
          let xPos2 = marginLeft;
          colWidths.forEach((colW, idx) => {
            doc.setFillColor(white[0], white[1], white[2]);
            doc.setDrawColor(0, 0, 0);
            doc.setLineWidth(0.3);
            doc.rect(xPos2, yPosition, colW, 6, "FD");
            doc.setTextColor(black[0], black[1], black[2]);
            doc.text(headers[idx], xPos2 + 1, yPosition + 4.5, {
              maxWidth: colW - 2,
            });
            xPos2 += colW;
          });
          yPosition += 8;
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6.5);
        }

        const rowData = [
          cleanData(dossier.numero_dossier_pil || ""),
          cleanData(dossier.demandeur || ""),
          cleanData(dossier.nom_defendeurs || ""),
          dossier.requettePourvoi?.date_depot_pourvoi
            ? new Date(
                dossier.requettePourvoi.date_depot_pourvoi,
              ).toLocaleDateString("fr-FR")
            : "—",
          cleanData(dossier.requettePourvoi?.ref_notification_pourvoi || ""),
          dossier.est_enroller === 1 || dossier.est_enroller === true
            ? "Enrôlé"
            : "Non enrôlé",
        ];

        let xPos3 = marginLeft;
        colWidths.forEach((colW, idx) => {
          doc.setDrawColor(0, 0, 0);
          doc.setLineWidth(0.2);
          doc.rect(xPos3, yPosition, colW, rowHeight);
          doc.setTextColor(black[0], black[1], black[2]);
          doc.text(rowData[idx], xPos3 + 1, yPosition + 3.8, {
            maxWidth: colW - 2,
          });
          xPos3 += colW;
        });

        yPosition += rowHeight;
      });

      // Pied de page
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.setTextColor(black[0], black[1], black[2]);
      doc.text(
        `Fin du rapport - ${filteredForExport.length} requête(s) exportée(s)`,
        pageWidth / 2,
        pageHeight - 7,
        { align: "center" },
      );

      doc.save(
        `Export_Requetes_Pourvoi_${new Date().toISOString().split("T")[0]}.pdf`,
      );
      success("✅ Exportation PDF réussie !");
    } catch (err) {
      console.error("Erreur lors de l'exportation:", err);
      error("Erreur lors de l'exportation en PDF");
    }
  };

  const getStatusBadge = (dossier) => {
    const isEnrolled =
      dossier.est_enroller === 1 ||
      dossier.est_enroller === true ||
      dossier.est_enroller === "1";
    const status = isEnrolled ? STATUS.ENROLLE : STATUS.NOT_ENROLLE;
    const config = STATUS_CONFIG[status] || {
      label: status,
      color: "#6b7280",
      bg: "#f3f4f6",
    };

    return (
      <span
        className="status-badge"
        style={{
          backgroundColor: config.bg,
          color: config.color,
          borderColor: config.color,
        }}
      >
        {config.icon}
        <span>{config.label}</span>
      </span>
    );
  };

  const renderPagination = () => {
    const pages = [];
    const maxVisiblePages = 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          className={`pagination-btn ${currentPage === i ? "active" : ""}`}
          onClick={() => setCurrentPage(i)}
          disabled={loading}
        >
          {i}
        </button>,
      );
    }

    return (
      <div className="pagination-container">
        <div className="pagination-info">
          📋 Affichage de{" "}
          <strong>{Math.min((currentPage - 1) * 4 + 1, totalItems)}</strong> à{" "}
          <strong>{Math.min(currentPage * 4, totalItems)}</strong> sur{" "}
          <strong>{totalItems}</strong> requête
          {totalItems > 1 ? "s" : ""}
          {(searchTerm || Object.values(filters).some(Boolean)) &&
            getFilteredDossiers().length < dossiers.length && (
              <>
                {" "}
                (
                <strong className="filtered-count">
                  {getFilteredDossiers().length}
                </strong>{" "}
                filtrée(s) sur {dossiers.length})
              </>
            )}
        </div>

        <div className="pagination-buttons">
          <button
            className="pagination-btn icon"
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1 || loading}
            title="Première page"
          >
            <FiChevronsLeft />
          </button>

          <button
            className="pagination-btn icon"
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1 || loading}
            title="Page précédente"
          >
            <FiChevronLeft />
          </button>

          {startPage > 1 && <span className="pagination-ellipsis">...</span>}
          {pages}
          {endPage < totalPages && (
            <span className="pagination-ellipsis">...</span>
          )}

          <button
            className="pagination-btn icon"
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages || loading}
            title="Page suivante"
          >
            <FiChevronRight />
          </button>

          <button
            className="pagination-btn icon"
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages || loading}
            title="Dernière page"
          >
            <FiChevronsRight />
          </button>
        </div>
      </div>
    );
  };

  const renderFilters = () => (
    <div className={`filters-panel ${showFilters ? "open" : ""}`}>
      <div className="filters-header">
        <h3>Filtres</h3>
        <button className="close-filters" onClick={() => setShowFilters(false)}>
          <FiChevronRight />
        </button>
      </div>

      <div className="filters-content">
        <div className="filter-group">
          <label>Statut Enrôlement</label>
          <select
            value={filters.status}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, status: e.target.value }))
            }
            className="filter-select"
          >
            <option value="">Tous les statuts</option>
            {Object.entries(STATUS_CONFIG).map(([value, config]) => (
              <option key={value} value={value}>
                {config.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>📋 Date Création Dossier</label>
          <input
            type="date"
            value={filters.created_at}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, created_at: e.target.value }))
            }
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label>📝 Date Dépôt Pourvoi</label>
          <input
            type="date"
            value={filters.date_depot_pourvoi}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                date_depot_pourvoi: e.target.value,
              }))
            }
            className="filter-input"
          />
        </div>

        <div className="filter-actions">
          <button
            className="btn btn-secondary"
            onClick={() => {
              setFilters({
                status: "",
                created_at: "",
                date_depot_pourvoi: "",
              });
              setSearchTerm("");
              setCurrentPage(1);
            }}
          >
            Réinitialiser
          </button>
          <button
            className="btn btn-primary"
            onClick={() => setShowFilters(false)}
          >
            Appliquer
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dossiers-pil-container">
      {/* Header */}
      <header className="dossiers-pil-header">
        <div className="dossiers-pil-header-content">
          <div className="dossiers-pil-header-title">
            <FiFileText className="dossiers-pil-header-icon" />
            <div>
              <h1>Requêtes de Pourvoi</h1>
              <p className="dossiers-pil-header-subtitle">
                Gestion des requêtes de pourvoi des dossiers PIL
              </p>
            </div>
          </div>

          <div className="dossiers-pil-header-stats">
            <div className="dossiers-pil-stat-card">
              <div
                className="dossiers-pil-stat-icon"
                style={{ background: "#dbeafe", color: "#3b82f6" }}
              >
                <FiFileText />
              </div>
              <div className="dossiers-pil-stat-content">
                <span className="dossiers-pil-stat-value">{totalItems}</span>
                <span className="dossiers-pil-stat-label">Total requêtes</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="dossiers-pil-toolbar">
        <div className="dossiers-pil-search-container">
          <form onSubmit={handleSearch} className="dossiers-pil-search-form">
            <div className="dossiers-pil-search-input-wrapper">
              <FiSearch className="dossiers-pil-search-icon" />
              <input
                type="text"
                placeholder="Recherche rapide: numéro ou demandeur..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="dossiers-pil-search-input"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchTerm("")}
                  title="Effacer la recherche"
                >
                  <FiX />
                </button>
              )}
            </div>
          </form>

          <button
            className="btn btn-secondary icon-btn"
            onClick={() => setShowFilters(!showFilters)}
          >
            <FiFilter />
            <span>Filtrer</span>
          </button>
        </div>

        <div className="dossiers-pil-toolbar-actions">
          <button
            className="btn btn-secondary icon-btn"
            onClick={fetchDossiers}
            disabled={loading}
          >
            <FiRefreshCw className={loading ? "spinning" : ""} />
            <span>Actualiser</span>
          </button>

          <button className="btn btn-secondary icon-btn" onClick={handleExport}>
            <FiDownload />
            <span>Exporter</span>
          </button>

          <button
            className="btn btn-primary icon-btn"
            onClick={() => setShowAddForm(true)}
          >
            <FiPlus />
            <span>Nouvelle requête</span>
          </button>
        </div>
      </div>

      {/* Filtres */}
      {renderFilters()}

      {/* Contenu */}
      <div
        className={`dossiers-pil-main-content ${showFilters ? "with-filters" : ""}`}
      >
        {loading ? (
          <div className="dossiers-pil-loading-container">
            <div className="dossiers-pil-spinner"></div>
            <p>Chargement des requêtes...</p>
          </div>
        ) : dossiers.length === 0 || getFilteredDossiers().length === 0 ? (
          <div className="dossiers-pil-empty-state">
            <div className="dossiers-pil-empty-icon">
              <FiFileText />
            </div>
            <h3>Aucune requête de pourvoi trouvée</h3>
            <p>
              {searchTerm || Object.values(filters).some(Boolean)
                ? "Aucun résultat ne correspond à vos critères"
                : "Aucun dossier n'a de requête de pourvoi enregistrée"}
            </p>
          </div>
        ) : (
          <>
            {/* Grid des requêtes */}
            <div className="dossiers-pil-grid">
              {getFilteredDossiers().map((dossier) => (
                <div
                  key={dossier.id}
                  className="dossiers-pil-dossier-card"
                  onMouseLeave={() => setShowActionsMenu(null)}
                >
                  <div className="dossiers-pil-card-header">
                    <div className="dossiers-pil-dossier-number">
                      <FiHash />
                      <span>{dossier.numero_dossier_pil}</span>
                    </div>

                    <div className="dossiers-pil-card-actions">
                      <button
                        className="dossiers-pil-more-actions-btn"
                        onClick={() =>
                          setShowActionsMenu(
                            showActionsMenu === dossier.id ? null : dossier.id,
                          )
                        }
                      >
                        <FiMoreVertical />
                      </button>

                      {showActionsMenu === dossier.id && (
                        <div className="dossiers-pil-actions-menu">
                          <button
                            className="dossiers-pil-action-item"
                            onClick={() => setSelectedDossier(dossier)}
                          >
                            <FiEye />
                            <span>Voir détails</span>
                          </button>
                          <button
                            className="dossiers-pil-action-item"
                            onClick={() => {
                              setEditingPourvoi(dossier.requettePourvoi);
                              setShowEditForm(true);
                              setShowActionsMenu(null);
                            }}
                          >
                            <FiEdit2 />
                            <span>Modifier</span>
                          </button>
                          <button
                            className="dossiers-pil-action-item dossiers-pil-action-item-delete"
                            onClick={() => handleDelete(dossier.id)}
                          >
                            <FiTrash2 />
                            <span>Supprimer</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="dossiers-pil-card-body">
                    <div className="dossiers-pil-dossier-info">
                      <div className="dossiers-pil-info-item">
                        <FiUser />
                        <div>
                          <label>Demandeur</label>
                          <span className="value">{dossier.demandeur}</span>
                        </div>
                      </div>

                      <div className="dossiers-pil-info-item">
                        <FiCalendar />
                        <div>
                          <label>Date Dépôt Pourvoi</label>
                          <span className="value">
                            {dossier.requettePourvoi?.date_depot_pourvoi
                              ? new Date(
                                  dossier.requettePourvoi.date_depot_pourvoi,
                                ).toLocaleDateString("fr-FR")
                              : "—"}
                          </span>
                        </div>
                      </div>

                      <div className="dossiers-pil-info-item">
                        <FiFileText />
                        <div>
                          <label>Référence Notification</label>
                          <span className="value">
                            {dossier.requettePourvoi
                              ?.ref_notification_pourvoi || "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="dossiers-pil-card-footer">
                    <div className="card-footer-top">
                      {getStatusBadge(dossier)}
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => setSelectedDossier(dossier)}
                        title="Voir les détails"
                      >
                        <FiEye />
                        <span>Détails</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {renderPagination()}
          </>
        )}
      </div>

      {/* Modal détails */}
      {selectedDossier && (
        <div
          className="modal-detail-overlay"
          onClick={() => setSelectedDossier(null)}
        >
          <div
            className="modal-detail-container"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-detail-header">
              <div className="modal-detail-header-content">
                <div>
                  <h2>{selectedDossier.numero_dossier_pil}</h2>
                  <p className="modal-detail-subtitle">
                    {selectedDossier.demandeur}
                  </p>
                </div>
              </div>
              <button
                className="modal-detail-close"
                onClick={() => setSelectedDossier(null)}
                title="Fermer"
              >
                <FiX size={24} />
              </button>
            </div>

            <div className="modal-detail-body">
              {/* === INFORMATIONS PRINCIPALES === */}
              <section className="detail-section">
                <h3 className="section-title">📋 Informations Principales</h3>
                <div className="detail-grid">
                  <div className="detail-card">
                    <span className="detail-label">Numéro Dossier PIL</span>
                    <span className="detail-value">
                      {selectedDossier.numero_dossier_pil}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Demandeur</span>
                    <span className="detail-value">
                      {selectedDossier.demandeur || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Défendeurs</span>
                    <span className="detail-value">
                      {selectedDossier.nom_defendeurs || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Domicile Défendeurs</span>
                    <span className="detail-value">
                      {selectedDossier.domicile_defendeurs || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Décision Attaquée</span>
                    <span className="detail-value">
                      {selectedDossier.decision_attaquee || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Juridiction Provenance</span>
                    <span className="detail-value">
                      {selectedDossier.juridiction_provenance || "—"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Statut Enrôlement</span>
                    <span className="status-inline">
                      {selectedDossier.est_enroller
                        ? "✓ Enrôlé"
                        : "✗ Non enrôlé"}
                    </span>
                  </div>
                  <div className="detail-card">
                    <span className="detail-label">Date Création</span>
                    <span className="detail-value">
                      {selectedDossier.created_at
                        ? new Date(
                            selectedDossier.created_at,
                          ).toLocaleDateString("fr-FR", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </span>
                  </div>
                </div>
              </section>

              {/* === REQUÊTE DE POURVOI SECTION === */}
              <section className="complements-section">
                <h3 className="section-title">📝 Requête Pourvoi</h3>
                <div className="complements-grid">
                  <div className="complement-card">
                    <div className="complement-header">
                      <h4>📝 Détails Requête Pourvoi</h4>
                    </div>
                    <div className="complement-body">
                      {selectedDossier.requettePourvoi ? (
                        <div className="complement-details">
                          <div className="complement-row">
                            <span className="label">Date Dépôt Pourvoi:</span>
                            <span>
                              {selectedDossier.requettePourvoi
                                .date_depot_pourvoi
                                ? new Date(
                                    selectedDossier.requettePourvoi
                                      .date_depot_pourvoi,
                                  ).toLocaleDateString("fr-FR")
                                : "—"}
                            </span>
                          </div>
                          <div className="complement-row">
                            <span className="label">Réf Notification:</span>
                            <span>
                              {selectedDossier.requettePourvoi
                                .ref_notification_pourvoi || "—"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="complement-empty">
                          📭 Pas de données disponibles
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Formulaire Ajout Requête Pourvoi */}
      <RequettePourvoiForm
        isOpen={showAddForm}
        onClose={() => setShowAddForm(false)}
        onSuccess={() => {
          // Ajouter un petit délai pour laisser le backend invalider son cache
          setTimeout(() => {
            setSearchTerm("");
            setFilters({
              status: "",
              created_at: "",
              date_depot_pourvoi: "",
            });
            setCurrentPage(1);
            // Recharger les dossiers pour voir la nouvelle requête
            fetchDossiers();
            console.log("✅ Données mises à jour automatiquement (avec délai)");
          }, 300);
        }}
        toast={{ success, error }}
      />

      {/* Formulaire Modification Requête Pourvoi */}
      <RequettePourvoiEditForm
        isOpen={showEditForm}
        requette={editingPourvoi}
        dossierId={selectedDossier?.id}
        onClose={() => {
          setShowEditForm(false);
          setEditingPourvoi(null);
        }}
        onSuccess={() => {
          // Ajouter un petit délai pour laisser le backend invalider son cache
          setTimeout(() => {
            setSearchTerm("");
            setFilters({
              status: "",
              created_at: "",
              date_depot_pourvoi: "",
            });
            setCurrentPage(1);
            setSelectedDossier(null);
            // Recharger les dossiers pour voir la requête modifiée
            fetchDossiers();
            console.log(
              "✅ Données mises à jour automatiquement après modification (avec délai)",
            );
          }, 300);
        }}
        toast={{ success, error }}
      />
    </div>
  );
}
