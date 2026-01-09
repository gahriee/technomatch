import React, { useEffect, useState, useCallback, useMemo, memo } from "react";
import { useNavigate, Link, useOutletContext } from "react-router-dom";
import {
    IoIosArrowBack,
    IoIosArrowForward,
    IoIosList,
    IoIosCheckmarkCircle,
    IoIosPause,
    IoIosCreate,
    IoIosArchive,
    IoIosRefresh,
    IoIosSearch,
    IoIosWarning,
    IoIosOptions,
    IoMdAdd,
} from "react-icons/io";
import { FaFilter, FaTable } from "react-icons/fa";
import Select from "../../components/common/Select";
import Input from "../../components/common/Input";
import Table from "../../components/common/Table";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import styles from "./ProblemList.module.scss";
import { useProblemStore } from "../../stores/useProblemStore";
import { apiRequest } from "../../utils/apiRequests";

const FIXED_ROWS_PER_PAGE = 10;

const debounce = (func, delay) => {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => func.apply(this, args), delay);
  };
};

const DemographicCard = memo(({ title, value, icon, description, isLoading }) => (
  <Card
    title={title}
    value={value}
    Icon={icon}
    loading={isLoading}
    description={description}
  />
));

const ProblemList = () => {
    const navigate = useNavigate();
    const { addNotification } = useOutletContext();
    
    const {
        problems,
        pagination,
        demographics,
        filters,
        rowsPerPage,
        sortBy,
        setProblems,
        setPagination,
        setDemographics,
        setFilters,
        setRowsPerPage,
        setSortBy
    } = useProblemStore();
    
    const [initialLoading, setInitialLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [demographicLoading, setDemographicLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [problemToArchive, setProblemToArchive] = useState(null);
    const [problemToActivate, setProblemToActivate] = useState(null);
    const [searchInput, setSearchInput] = useState(filters.search || "");

    const difficultyOptions = [
        { value: "easy", label: "Easy", type: "difficulty" },
        { value: "medium", label: "Medium", type: "difficulty" },
        { value: "hard", label: "Hard", type: "difficulty" },
    ];

    const statusOptions = [
        { value: "active", label: "Active", type: "status" },
        { value: "archived", label: "Inactive", type: "status" },
    ];

    const handleDifficultySelect = useCallback((e) => {
        const value = e.target.value;
        setProblems([]);
        setPagination({});
        setFilters({ ...filters, difficulties: value ? [value] : [] });
    }, [setFilters, filters, setProblems, setPagination]);

    const handleStatusSelect = useCallback((e) => {
        const value = e.target.value;
        setProblems([]);
        setPagination({});
        setFilters({ ...filters, statuses: value ? [value] : [] });
    }, [setFilters, filters, setProblems, setPagination]);

    const columns = useMemo(() => [
        {
            Header: "ID",
            accessor: "id",
            sortable: true,
            Cell: ({ value }) => value,
        },
        {
            Header: "Title",
            accessor: "title",
            sortable: true,
            Cell: ({ value }) => value || "N/A",
        },
        {
            Header: "Created By",
            accessor: "user_profile",
            sortable: true,
            Cell: ({ value }) =>
                value?.first_name && value?.last_name
                    ? `${value.first_name} ${value.last_name}`
                    : "N/A",
        },
        {
            Header: "Difficulty",
            accessor: "difficulty",
            sortable: true,
            Cell: ({ value }) => {
                const difficultyClass = `difficulty${value.charAt(0).toUpperCase() + value.slice(1)}`;
                return <span className={styles[difficultyClass]}>{value || "N/A"}</span>;
            },
        },
        {
            Header: "Status",
            accessor: "status",
            sortable: true,
            Cell: ({ value }) => {
                return value === "active" ? 
                    <span className={`${styles.status} ${styles.statusActivated}`}>
                        <IoIosCheckmarkCircle /> Active
                    </span> : 
                    <span className={`${styles.status} ${styles.statusDeactivated}`}>
                        <IoIosPause /> Inactive
                    </span>;
            },
        },
        {
            Header: "Action",
            accessor: "action",
            Cell: ({ row }) => (
                <div className={styles.actionColumn} onClick={(e) => e.stopPropagation()}>
                    <span className={styles.tooltipWrapper}>
                        <Button
                            onClick={() => editProblem(row.id)}
                            variant="outline-warning"
                            size="sm"
                            aria-label="Edit Problem"
                        >
                            <IoIosCreate />
                        </Button>
                        <span className={styles.tooltip}>Edit Problem</span>
                    </span>
                    {row.original.status === "active" ? (
                        <span className={styles.tooltipWrapper}>
                            <Button
                                onClick={() => openArchiveModal(row.original)}
                                variant="outline-error"
                                size="sm"
                                aria-label="Archive Problem"
                            >
                                <IoIosArchive />
                            </Button>
                            <span className={styles.tooltip}>Archive Problem</span>
                        </span>
                    ) : (
                        <span className={styles.tooltipWrapper}>
                            <Button
                                onClick={() => openActivateModal(row.original)}
                                variant="outline-success"
                                size="sm"
                                aria-label="Activate Problem"
                            >
                                <IoIosRefresh />
                            </Button>
                            <span className={styles.tooltip}>Activate Problem</span>
                        </span>
                    )}
                </div>
            ),
        },
    ], []);

    const fetchDemographics = useCallback(async () => {
        setDemographicLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await apiRequest(
                "/api/professor/problems/demographics",
                {},
                "get",
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (response.status === "success" && response.data) {
                setDemographics(response.data);
            } else {
                setDemographics({
                    total_problems: 0,
                    total_easy: 0,
                    total_medium: 0,
                    total_hard: 0,
                    total_active: 0,
                    total_inactive: 0,
                });
            }
        } catch (err) {
            setDemographics({
                total_problems: 0,
                total_easy: 0,
                total_medium: 0,
                total_hard: 0,
                total_active: 0,
                total_inactive: 0,
            });
        } finally {
            setDemographicLoading(false);
        }
    }, [setDemographics]);

    const fetchProblems = useCallback(
        async (page = 1, filtersArg = filters, rows = FIXED_ROWS_PER_PAGE, sort = sortBy) => {
            setLoading(true);
            setError(null);
            try {
                const token = localStorage.getItem("token");
                const params = {
                    page,
                    difficulty: filtersArg.difficulties,
                    status: filtersArg.statuses,
                    search: filtersArg.search,
                    rows,
                    sort_by: sort?.field,
                    sort_direction: sort?.direction,
                };
                
                const response = await apiRequest(
                    "/api/professor/problems",
                    params,
                    "get",  
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                
                if (response.status === "success" && response.data) {
                    setProblems(response.data || []);
                    setPagination(response.meta?.pagination || {});
                } else {
                    setProblems([]);
                    setPagination({
                        current_page: 1,
                        total_pages: 1,
                        total: 0
                    });
                }
            } catch (err) {
                setProblems([]);
                setPagination({
                    current_page: 1,
                    total_pages: 1,
                    total: 0
                });
                setError(err.message || "Failed to fetch problems");
            } finally {
                setLoading(false);
                setInitialLoading(false);
            }
        },
        [setProblems, setPagination, filters, sortBy]
    );

    const handlePageChange = useCallback((page) => {
        fetchProblems(page);
    }, [fetchProblems]);

    const handleSort = useCallback(
        (sort) => {
            setSortBy(sort);
            fetchProblems(1, filters, FIXED_ROWS_PER_PAGE, sort);
        },
        [fetchProblems, filters, setSortBy]
    );

    const debouncedSearch = useCallback(
        debounce((value) => {
            setProblems([]);
            setPagination({});
            setFilters({ ...filters, search: value });
        }, 500),
        [filters, setFilters, setProblems, setPagination]
    );

    const handleSearchChange = useCallback((e) => {
        const value = e.target.value;
        setSearchInput(value);
        debouncedSearch(value);
    }, [debouncedSearch]);

    const archiveProblem = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            addNotification("error", "No authentication token found. Please log in.");
            navigate("/login");
            return;
        }
        
        if (!problemToArchive?.id) {
            addNotification("error", "Invalid problem data for archiving");
            setShowModal(false);
            return;
        }
        
        try {
            await apiRequest(
                `/api/professor/problems/${problemToArchive.id}/archive`,
                {},
                "put",
                { headers: { Authorization: `Bearer ${token}` } }
            );

            addNotification("success", "Problem archived successfully!");

            // Manually update demographics
            setDemographics((prev) => ({
                ...prev,
                total_active: prev.total_active - 1,
                total_inactive: prev.total_inactive + 1,
            }));
            
            setShowModal(false);
            setProblemToArchive(null);
            setProblemToActivate(null);

            // Refresh ONLY the problem list to respect filters
            fetchProblems(pagination.current_page || 1);

        } catch (err) {
            addNotification("error", "Failed to archive problem");
        }
    }, [
        problemToArchive, 
        addNotification, 
        navigate, 
        setDemographics,
        fetchProblems,
        pagination
    ]);

    const activateProblem = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            addNotification("error", "No authentication token found. Please log in.");
            navigate("/login");
            return;
        }
        
        if (!problemToActivate?.id) {
            addNotification("error", "Invalid problem data for activation");
            setShowModal(false);
            return;
        }
        
        try {
            await apiRequest(
                `/api/professor/problems/${problemToActivate.id}/activate`,
                {},
                "put",
                { headers: { Authorization: `Bearer ${token}` } }
            );

            addNotification("success", "Problem activated successfully!");

            // Manually update demographics
            setDemographics((prev) => ({
                ...prev,
                total_active: prev.total_active + 1,
                total_inactive: prev.total_inactive - 1,
            }));
            
            setShowModal(false);
            setProblemToArchive(null);
            setProblemToActivate(null);

            // Refresh ONLY the problem list to respect filters
            fetchProblems(pagination.current_page || 1);

        } catch (err) {
            addNotification("error", "Failed to activate problem");
        }
    }, [
        problemToActivate, 
        addNotification, 
        navigate, 
        setDemographics,
        fetchProblems,
        pagination
    ]);

    const openArchiveModal = useCallback((problem) => {
        setProblemToArchive(problem);
        setShowModal(true);
    }, []);

    const openActivateModal = useCallback((problem) => {
        setProblemToActivate(problem);
        setShowModal(true);
    }, []);

    const closeModal = useCallback(() => {
        setShowModal(false);
        setProblemToActivate(null);
        setProblemToArchive(null);
    }, []);

    const editProblem = useCallback((problemId) => {
        navigate(`/problems/update/${problemId}`);
    }, [navigate]);

    const handleResetFilters = useCallback(() => {
        const resetFilters = { search: "", difficulties: [], statuses: [] };
        setFilters(resetFilters);
        setSearchInput("");
        setSortBy(null);
        
        setProblems([]);
        setPagination({
            current_page: 1,
            total_pages: 1,
            total: 0
        });
    }, [setFilters, setSortBy, setProblems, setPagination]);

    const demographicCards = useMemo(() => (
        <>
            <DemographicCard
                title="Problems"
                value={demographics.total_problems}
                icon={IoIosList}
                isLoading={demographicLoading}
                description="Current total of problems"
            />
            <DemographicCard
                title="Easy"
                value={demographics.total_easy}
                icon={IoIosList}
                isLoading={demographicLoading}
                description="Current total of easy problems"
            />
            <DemographicCard
                title="Medium"
                value={demographics.total_medium}
                icon={IoIosList}
                isLoading={demographicLoading}
                description="Current total of medium problems"
            />
            <DemographicCard
                title="Hard"
                value={demographics.total_hard}
                icon={IoIosList}
                isLoading={demographicLoading}
                description="Current total of hard problems"
            />
            <DemographicCard
                title="Active"
                value={demographics.total_active}
                icon={IoIosCheckmarkCircle}
                isLoading={demographicLoading}
                description="Current active problems"
            />
            <DemographicCard
                title="Inactive"
                value={demographics.total_inactive}
                icon={IoIosPause}
                isLoading={demographicLoading}
                description="Current inactive problems"
            />
        </>
    ), [
        demographics.total_problems,
        demographics.total_easy,
        demographics.total_medium,
        demographics.total_hard,
        demographics.total_active,
        demographics.total_inactive,
        demographicLoading
    ]);

    useEffect(() => {
        if (demographics.total_problems === 0) {
            fetchDemographics();
        }
    }, [fetchDemographics, demographics.total_problems]);

    useEffect(() => {
        if (rowsPerPage !== FIXED_ROWS_PER_PAGE) {
            setRowsPerPage(FIXED_ROWS_PER_PAGE);
        }
        
        const hasActiveFilters = filters.search || filters.difficulties.length > 0 || filters.statuses.length > 0 || sortBy;
        const shouldFetch = (problems.length === 0 && pagination.total === 0) || hasActiveFilters;
        
        if (shouldFetch) {
            fetchProblems(1, filters, FIXED_ROWS_PER_PAGE, sortBy);
        }
    }, [filters, sortBy, fetchProblems, setRowsPerPage, rowsPerPage]);

    if (initialLoading) {
        return (
            <div className={styles.loadingContainer}>
                <div className={styles.loadingContent}>
                    <Spinner size="large" />
                    <h2>Loading Problem Management</h2>
                    <p>Please wait while we fetch the problem data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.problemListContainer}>
            <div className={styles.headerContainer}>
                <h2>Problem Management</h2>
                <div className={styles.headerActions}>
                    <Button
                        variant="primary"
                        as={Link}
                        to="/problems/create"
                        hoverEffect="shine"
                    >
                        <IoMdAdd />
                        Create Problem
                    </Button>
                    <Button 
                        variant="outline"
                        onClick={() => {
                            setLoading(true);
                            setInitialLoading(true);
                            fetchProblems(pagination.current_page || 1);
                            fetchDemographics();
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

            <div className={styles.demographicContainer}>
                {demographicCards}
            </div>

            {error && (
                <div className={styles.error}>
                    <IoIosWarning />
                    {error}
                </div>
            )}

            <div className={styles.filterContainer}>
                <div className={styles.col}>
                    <h3><FaFilter /> Filter Problems</h3>
                    <div className={styles.row}>
                        <Input
                            type="text"
                            id="search"
                            value={searchInput}
                            onChange={handleSearchChange}
                            placeholder="Search problems..."
                            icon={<IoIosSearch />}
                        />
                        <Select
                            id="difficulty"
                            value={(filters.difficulties && filters.difficulties[0]) || ""}
                            onChange={handleDifficultySelect}
                            options={difficultyOptions}
                            placeholder="Filter by difficulty"
                        />
                        <Select
                            id="status"
                            value={(filters.statuses && filters.statuses[0]) || ""}
                            onChange={handleStatusSelect}
                            options={statusOptions}
                            placeholder="Filter by status"
                        />
                        <Button onClick={handleResetFilters} variant="primary" hoverEffect="shine">
                            <IoIosOptions /> Reset
                        </Button>
                    </div>
                </div>
            </div>

            <div className={styles.tableContainer}>
                <h3><FaTable /> Problem List</h3>
                {loading ? (
                    <div className={styles.loadingContainer}>
                        <Spinner size="large" />
                        <p>Loading problems...</p>
                    </div>
                ) : problems.length === 0 ? (
                    <div className={styles.noResults}>
                        <IoIosWarning />
                        <p>{pagination.hasOwnProperty('total') ? 'No problems found matching your filters.' : 'No problems in the system.'}</p>
                    </div>
                ) : (
                    <Table
                        columns={columns}
                        data={problems}
                        noDataMessage="No problems found matching your filters."
                        sortBy={sortBy}
                        onSort={handleSort}
                    />
                )}
            </div>

            <div className={styles.pagination}>
                <div className={styles.paginationControls}>
                    <div className={styles.paginationRows}>
                    </div>

                    <div className={styles.paginationPages}>
                        <span className={styles.paginationInfo}>
                            {pagination.current_page && pagination.total_pages
                                ? `Page ${pagination.current_page} of ${pagination.total_pages}`
                                : `Page ${pagination.current_page || 1} of ${pagination.total_pages || 1}`}
                        </span>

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
                                {(pagination.total_pages > 0 || problems.length === 0) ? (
                                    [...Array(Math.max(pagination.total_pages || 1, 1))].map((_, index) => {
                                        const pageNumber = index + 1;
                                        const currentPage = pagination.current_page || 1;
                                        const totalPages = pagination.total_pages || 1;
                                        
                                        if (
                                            pageNumber === 1 ||
                                            pageNumber === totalPages ||
                                            (pageNumber >= currentPage - 1 && 
                                            pageNumber <= currentPage + 1)
                                        ) {
                                            return (
                                                <Button
                                                    key={pageNumber}
                                                    onClick={() => handlePageChange(pageNumber)}
                                                    variant={pageNumber === currentPage ? "primary" : "outline"}
                                                    size="sm"
                                                >
                                                    {pageNumber}
                                                </Button>
                                            );
                                        } else if (
                                            (pageNumber === 2 && currentPage > 3) ||
                                            (pageNumber === totalPages - 1 && 
                                            currentPage < totalPages - 2)
                                        ) {
                                            return <span key={pageNumber} className={styles.pageDots}>...</span>;
                                        } else {
                                            return null;
                                        }
                                    })
                                ) : null}
                            </div>
                            <Button
                                onClick={() => handlePageChange((pagination.current_page || 1) + 1)}
                                variant="outline"
                                disabled={
                                    (pagination.current_page || 1) >= (pagination.total_pages || 1) ||
                                    !pagination.total_pages
                                }
                                size="sm"
                            >
                                <IoIosArrowForward />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmationModal
                isOpen={showModal}
                title={problemToActivate ? "Activate Problem" : "Archive Problem"}
                message={
                    problemToActivate 
                        ? `Are you sure you want to activate the problem "${problemToActivate?.title}"?`
                        : `Are you sure you want to archive the problem "${problemToArchive?.title}"?`
                }
                icon={<IoIosWarning />}
                iconColor="warning"
                confirmText="Confirm"
                cancelText="Cancel"
                confirmVariant={problemToActivate ? "success" : "error"}
                confirmIcon={problemToActivate ? <IoIosRefresh /> : <IoIosArchive />}
                onConfirm={problemToActivate ? activateProblem : archiveProblem}
                onCancel={closeModal}
                isLoading={loading}
            />
        </div>
    );
};

export default memo(ProblemList);