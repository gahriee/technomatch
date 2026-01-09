import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { 
  IoMdAdd, 
  IoIosWarning,
  IoIosRefresh, 
  IoIosOptions, 
  IoIosSearch,
  IoIosArrowBack,
  IoIosArrowForward
} from "react-icons/io";
import { FaFilter } from "react-icons/fa";
import styles from "./CompetitionList.module.scss";
import CompetitionCard from "../../components/common/CompetitionCard";
import Spinner from "../../components/common/Spinner";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import { timeFormatting } from "../../utils/formUtils";
import { useCompetitionStore } from "../../stores/professor/useCompetitionStore";
import { apiRequest } from "../../utils/apiRequests"; 
import { getStorageUrl } from "../../config/api";
import ModuleLoader from "../../components/common/ModuleLoader";

const statusOptions = [
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const debounce = (func, delay) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
  };
};

const CompetitionList = () => {
  const { addNotification } = useOutletContext(); 
  const {
    competitions,
    pagination,
    filters,
    rowsPerPage,
    setCompetitions,
    setPagination,
    setFilters,
  } = useCompetitionStore();
  
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [error, setError] = useState(null);
  const [modalItem, setModalItem] = useState(null);
  const [searchInput, setSearchInput] = useState(filters.search || "");
  const fetchCompetitions = useCallback(async (page = 1, currentFilters = filters) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      const params = {
        page,
        rows: rowsPerPage,
        search: currentFilters.search,
        status: currentFilters.status,
      };

      const res = await apiRequest(
        "/api/professor/competitions",
        params,
        "get",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (res.status === "success" && res.data) {
        setCompetitions(res.data.items || []);
        setPagination(res.data.pagination || {});
      } else {
        setCompetitions([]);
        setPagination({});
      }
    } catch (err) {
      console.error("Error fetching competitions:", err);
      setError(err?.message || "Failed to fetch competitions");
      setCompetitions([]);
      setPagination({});
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [rowsPerPage, setCompetitions, setPagination]);


  const handlePageChange = useCallback((page) => {
    if (page >= 1 && page <= (pagination.total_pages || 1)) {
      fetchCompetitions(page, filters);
    }
  }, [fetchCompetitions, filters, pagination.total_pages]);

  const debouncedSearch = useCallback(
    debounce((value) => {
        setCompetitions([]); 
        setFilters({ ...filters, search: value });
    }, 500),
    [filters, setFilters, setCompetitions]
  );

  const handleSearchChange = useCallback((e) => {
    const value = e.target.value;
    setSearchInput(value);
    debouncedSearch(value);
  }, [debouncedSearch]);

  const handleStatusChange = useCallback((e) => {
    const value = e.target.value;
    setFilters({ ...filters, status: value });
  }, [filters, setFilters]);

  const handleResetFilters = useCallback(() => {
    setSearchInput("");
    setFilters({ search: "", status: "" });
  }, [setFilters]);

  useEffect(() => {
    const isInitialLoad = !pagination.hasOwnProperty('total');
    if (isInitialLoad) {
        setInitialLoading(true);
    }
    fetchCompetitions(1, filters);
  }, [filters, fetchCompetitions]); 
  if (initialLoading) {
    return <ModuleLoader title="Loading Competitions" message="Please wait while we load the competitions data..."/>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Competitions</h2>
        <div className={styles.headerActions}>
          <Button
            variant="primary"
            as={Link}
            to="/competitions/create"
            hoverEffect="shine"
          >
            <IoMdAdd />
            Create
          </Button>
          <Button
            variant="outline"
            onClick={() => {
                setLoading(true);
                fetchCompetitions(pagination.current_page || 1, filters);
            }}
            disabled={loading}
            hoverEffect="standard"
          >
            <span className={loading ? styles.spinning : ''}>
              <IoIosRefresh />
            </span>
            Refresh
          </Button>
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.filterContainer}>
        <div className={styles.col}>
          <h3><FaFilter /> Filter Competitions</h3>
          <div className={styles.row}>
            <Input 
                id="search" 
                placeholder="Search by title..." 
                value={searchInput} 
                onChange={handleSearchChange}
                icon={<IoIosSearch />}
            />
            <Select 
                id="status" 
                value={filters.status || ""} 
                onChange={handleStatusChange} 
                options={statusOptions} 
                placeholder="All Statuses"
            />
            <Button onClick={handleResetFilters} variant="primary" hoverEffect="shine">
              <IoIosOptions /> Reset
            </Button>
          </div>
        </div>
      </div>

      {loading && !initialLoading ? (
        <div className={styles.loading}>
          <Spinner size="large" />
          <p>Updating results...</p>
        </div>
      ) : competitions.length === 0 ? (
        <div className={styles.noResults}>
            <IoIosWarning />
            <p>{pagination.hasOwnProperty('total') ? 'No competitions found matching your filters.' : 'No competitions in the system.'}</p>
        </div>
      ) : (
        <>
          <div className={styles.grid}>
            {competitions.map(item => (
              <CompetitionCard
                key={item.id}
                title={item.title}
                description={item.description}
                poster={getStorageUrl(item.poster)}
                status={item.status}
                date={item.date}
                time={item.time}
                duration={item.duration}
                onClick={() => setModalItem(item)}
              />
            ))}
          </div>

          <div className={styles.pagination}>
            <div className={styles.paginationInfo}>
               Page {pagination.current_page || 1} of {pagination.total_pages || 1}
            </div>
            <div className={styles.paginationButtons}>
              <Button
                onClick={() => handlePageChange((pagination.current_page || 1) - 1)}
                variant="outline"
                disabled={(pagination.current_page || 1) <= 1}
                size="sm"
              >
                <IoIosArrowBack />
              </Button>
              
              <div className={styles.pageNumbers}>
                 {pagination.total_pages > 0 && [...Array(pagination.total_pages)].map((_, i) => {
                    const page = i + 1;
                    const current = pagination.current_page || 1;
                    const total = pagination.total_pages;
                    
                
                    if (
                      page === 1 || 
                      page === total || 
                      (page >= current - 1 && page <= current + 1)
                    ) {
                      return (
                        <Button 
                          key={page} 
                          onClick={() => handlePageChange(page)}
                          variant={page === current ? "primary" : "outline"}
                          size="sm"
                        >
                          {page}
                        </Button>
                      );
                    } else if (
                      (page === 2 && current > 3) || 
                      (page === total - 1 && current < total - 2)
                    ) {
                      return <span key={page} className={styles.pageDots}>...</span>;
                    }
                    return null;
                 })}
              </div>

              <Button
                onClick={() => handlePageChange((pagination.current_page || 1) + 1)}
                variant="outline"
                disabled={(pagination.current_page || 1) >= (pagination.total_pages || 1)}
                size="sm"
              >
                <IoIosArrowForward />
              </Button>
            </div>
          </div>
        </>
      )}

      {modalItem && (
        <div className={styles.modalOverlay} onClick={() => setModalItem(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalPoster}>
              {modalItem.poster ? (
                <img src={getStorageUrl(modalItem.poster)} alt={modalItem.title} />
              ) : (
                <div className={styles.modalPosterFallback}>{modalItem.title?.[0] || 'C'}</div>
              )}
            </div>
            <div className={styles.modalBody}>
              <div>
                <div className={styles.modalHeader}>
                  <h3 className={styles.modalTitle}>{modalItem.title}</h3>
                  <Button variant="outline" size="sm" onClick={() => setModalItem(null)}>Close</Button>
                </div>
                
                <div className={styles.modalMeta}>
                  <span>Date: {modalItem.date ? new Date(modalItem.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'TBD'}</span>
                  <span>Time: {modalItem.time ? timeFormatting.to12Hour(modalItem.time) : 'TBD'}</span>
                  <span>Duration: {modalItem.duration ? `${modalItem.duration} mins` : 'TBD'}</span>
                  <span className={`${styles.statusBadge} ${styles[modalItem.status]}`}>{modalItem.status}</span>
                </div>
                
                <div className={styles.modalDescription}>
                    <h4>Description</h4>
                    <p>{modalItem.description || 'No description provided.'}</p>
                </div>
              </div>

              <div className={styles.modalActions}>
                <Button 
                    variant="outline" 
                    hoverEffect="standard" 
                    as={Link} 
                    to={`/competitions/update/${modalItem.id}`}
                >
                    Edit Details
                </Button>
                <Button 
                    variant="primary" 
                    hoverEffect="shine" 
                    as={Link} 
                    to={`/competitions/${modalItem.id}/participants`}
                >
                    Manage Participants
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetitionList;