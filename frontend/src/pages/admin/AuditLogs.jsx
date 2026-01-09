import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IoIosSearch, IoIosRefresh, IoIosWarning, IoIosListBox } from "react-icons/io";
import { FaFilter, FaTable } from "react-icons/fa";
import Select from "../../components/common/Select";
import Input from "../../components/common/Input";
import Table from "../../components/common/Table";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import styles from "./AuditLogs.module.scss";
import { apiRequest } from "../../utils/apiRequests";
import { useAuditStore } from "../../stores/admin/useAuditStore";
import { useNotificationStore } from "../../stores/admin/useNotificationStore";

const FIXED_ROWS_PER_PAGE = 10;

const debounce = (func, delay) => {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => func(...args), delay);
    };
};

const AuditLogs = () => {
    const {
        logs,
        pagination,
        filters,
        rowsPerPage,
        sortBy,
        setLogs,
        setPagination,
        setFilters,
        setRowsPerPage,
        setSortBy,
    } = useAuditStore();
    
    const { addNotification } = useNotificationStore();
    
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchInput, setSearchInput] = useState(filters.search || "");

    const roleOptions = [
        { value: "admin", label: "admin", type: "role" },
        { value: "professor", label: "professor", type: "role" },
        { value: "student", label: "student", type: "role" },
    ];

    const actionOptions = [
        { value: "CREATE", label: "CREATE", type: "action" },
        { value: "UPDATE", label: "UPDATE", type: "action" },
        { value: "DELETE", label: "DELETE", type: "action" },
    ];

    const handleRoleSelect = useCallback(
        (e) => {
            setLogs([]);
            setPagination({});
            setFilters({ ...filters, roles: e.target.value ? [e.target.value] : [] });
        },
        [filters, setFilters, setLogs, setPagination]
    );

    const handleActionSelect = useCallback(
        (e) => {
            setLogs([]);
            setPagination({});
            setFilters({ ...filters, actions: e.target.value ? [e.target.value] : [] });
        },
        [filters, setFilters, setLogs, setPagination]
    );

    const columns = useMemo(
        () => [
            { Header: "ID", accessor: "id", sortable: true },
            {
                Header: "Timestamp",
                accessor: "occurred_at",
                sortable: true,
                Cell: ({ value }) => (value ? new Date(value).toLocaleString() : "-"),
            },
            { Header: "User ID", accessor: "user_id", sortable: true },
            {
                Header: "Role",
                accessor: "user_role",
                sortable: true,
                Cell: ({ value }) => <span className={styles[`role${value}`] || ''}>{value || "N/A"}</span>,
            },
            { Header: "Action", accessor: "action", sortable: true },
            { Header: "Entity", accessor: "entity", sortable: true },
            { Header: "Entity ID", accessor: "entity_id", sortable: true },
            { Header: "IP", accessor: "ip_address", sortable: true },
            {
                Header: "User Agent",
                accessor: "user_agent",
                Cell: ({ value }) => (
                    <span title={value} className={styles.userAgent}>
                        {value ? (value.length > 40 ? `${value.slice(0, 40)}…` : value) : "-"}
                    </span>
                ),
            },
        ],
        []
    );

    const fetchLogs = useCallback(
        async (page = 1, filtersArg = filters, rows = FIXED_ROWS_PER_PAGE, sort = sortBy) => {
            setLoading(true);
            setError(null);
            try {
                const token = localStorage.getItem("token");
                const params = {
                    rows,
                    page,
                    search: filtersArg.search,
                    roles: filtersArg.roles,
                    actions: filtersArg.actions,
                    entities: filtersArg.entities,
                    sort_by: sort ? sort.id : undefined,
                    sort_direction: sort ? (sort.desc ? "desc" : "asc") : undefined,
                };

                const response = await apiRequest(
                    "/api/admin/audit-logs",
                    params,
                    "get",
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                if (response.status === "success" && response.data) {
                    setLogs(response.data.logs || []);
                    setPagination(response.data.pagination || {});
                } else {
                    setLogs([]);
                    setPagination({});
                }
            } catch (err) {
                setLogs([]);
                setPagination({});
                setError(err?.message || "Failed to fetch audit logs");
                addNotification("error", err?.message || "Failed to fetch audit logs");
            } finally {
                setLoading(false);
                setInitialLoading(false);
            }
        },
        [filters, sortBy, setLogs, setPagination, addNotification]
    );

    const handlePageChange = useCallback(
        (page) => fetchLogs(page),
        [fetchLogs]
    );

    const handleSort = useCallback(
        (sort) => {
            setSortBy(sort);
            fetchLogs(1, filters, FIXED_ROWS_PER_PAGE, sort);
        },
        [fetchLogs, filters, setSortBy]
    );

    const debouncedSearch = useCallback(
        debounce((value) => {
            setLogs([]);
            setPagination({});
            setFilters({ ...filters, search: value });
        }, 500),
        [filters, setFilters, setLogs, setPagination]
    );

    const handleSearchChange = useCallback(
        (e) => {
            const value = e.target.value;
            setSearchInput(value);
            debouncedSearch(value);
        },
        [debouncedSearch]
    );

    const handleResetFilters = useCallback(() => {
        const reset = { search: "", roles: [], actions: [], entities: [] };
        setFilters(reset);
        setSearchInput("");
        setSortBy(null);
        setLogs([]);
        setPagination({});
    }, [setFilters, setSortBy, setLogs, setPagination]);

    useEffect(() => {
        if (rowsPerPage !== FIXED_ROWS_PER_PAGE) {
            setRowsPerPage(FIXED_ROWS_PER_PAGE);
        }

        const isInitialOrReset = logs.length === 0 && !pagination.hasOwnProperty("total");
        const hasActiveFilters = filters.search || filters.roles.length > 0 || filters.actions.length > 0 || filters.entities.length > 0 || sortBy;

        if (isInitialOrReset || hasActiveFilters) {
            fetchLogs(1, filters, FIXED_ROWS_PER_PAGE, sortBy);
        }
    }, [fetchLogs, filters, sortBy, setRowsPerPage, rowsPerPage]);

    // --- New Helper for 3-Button Pagination Logic ---
    const getVisiblePages = () => {
        const total = pagination.total_pages || 0;
        const current = pagination.current_page || 1;

        // Case 1: Less than 3 pages, show all of them
        if (total <= 3) {
            return Array.from({ length: total }, (_, i) => i + 1);
        }

        // Case 2: At the start (1, 2, 3)
        if (current <= 2) {
            return [1, 2, 3];
        }

        // Case 3: At the end (total-2, total-1, total)
        if (current >= total - 1) {
            return [total - 2, total - 1, total];
        }

        // Case 4: Somewhere in the middle (current-1, current, current+1)
        return [current - 1, current, current + 1];
    };

    const visiblePages = getVisiblePages();

    if (initialLoading) {
        return (
            <div className={styles.loadingContainer}>
                <div className={styles.loadingContent}>
                    <Spinner size="large" />
                    <h2>Loading Audit Logs</h2>
                    <p>Please wait while we fetch the audit logs...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.auditLogsContainer}>
            <div className={styles.headerContainer}>
                <h2>Audit Logs</h2>
                <div className={styles.headerActions}>
                    <Button
                        variant="outline"
                        onClick={() => {
                            setLoading(true);
                            setInitialLoading(true);
                            fetchLogs(pagination.current_page || 1);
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

            <div className={styles.filterContainer}>
                <div className={styles.col}>
                    <h3><FaFilter /> Filter Logs</h3>
                    <div className={styles.row}>
                        <Input
                            type="text"
                            id="search"
                            value={searchInput}
                            onChange={handleSearchChange}
                            placeholder="Search by user, entity, IP, agent..."
                            icon={<IoIosSearch />}
                        />
                        <Select
                            id="role"
                            value={(filters.roles && filters.roles[0]) || ""}
                            onChange={handleRoleSelect}
                            options={roleOptions}
                            placeholder="Filter by role"
                        />
                        <Select
                            id="action"
                            value={(filters.actions && filters.actions[0]) || ""}
                            onChange={handleActionSelect}
                            options={actionOptions}
                            placeholder="Filter by action"
                        />
                        <Button onClick={handleResetFilters} variant="primary" hoverEffect="shine">
                            <IoIosListBox /> Reset
                        </Button>
                    </div>
                </div>
            </div>

            {error && (
                <div className={styles.error}>
                    <IoIosWarning />
                    {error}
                </div>
            )}

            <div className={styles.tableContainer}>
                <h3><FaTable /> Logs</h3>
                {loading ? (
                    <div className={styles.loadingContainer}>
                        <Spinner size="large" />
                        <p>Loading logs...</p>
                    </div>
                ) : logs.length === 0 ? (
                    <div className={styles.noResults}>
                        <IoIosWarning />
                        <p>{pagination.hasOwnProperty('total') ? 'No logs found with current filters.' : 'No audit logs yet.'}</p>
                    </div>
                ) : (
                    <Table
                        columns={columns}
                        data={logs}
                        noDataMessage="No logs found with current filters."
                        sortBy={sortBy}
                        onSort={handleSort}
                    />
                )}
            </div>

            <div className={styles.pagination}>
                <div className={styles.paginationControls}>
                    <div className={styles.paginationRows}>
                        {/* Empty container to maintain spacing if needed, or you can remove */}
                    </div>

                    <div className={styles.paginationPages}>
                        <span className={styles.paginationInfo}>
                            {pagination.total_pages > 0
                                ? `Page ${pagination.current_page} of ${pagination.total_pages}`
                                : "Page 0 of 0"}
                        </span>

                        <div className={styles.paginationButtons}>
                            <Button
                                onClick={() => handlePageChange(pagination.current_page - 1)}
                                variant="outline"
                                disabled={pagination.current_page <= 1}
                                size="sm"
                            >
                                «
                            </Button>

                            {visiblePages.map((pageNumber) => (
                                <Button
                                    key={pageNumber}
                                    onClick={() => handlePageChange(pageNumber)}
                                    variant={pageNumber === pagination.current_page ? "primary" : "outline"}
                                    size="sm"
                                >
                                    {pageNumber}
                                </Button>
                            ))}

                            <Button
                                onClick={() => handlePageChange(pagination.current_page + 1)}
                                variant="outline"
                                disabled={
                                    pagination.current_page >= pagination.total_pages || !pagination.total_pages
                                }
                                size="sm"
                            >
                                »
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuditLogs;