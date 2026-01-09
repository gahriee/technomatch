import { useEffect, useState, useCallback, useMemo, memo } from "react";
import { useNavigate, Link, useOutletContext } from "react-router-dom"; 
import {
    IoIosArrowBack,
    IoIosArrowForward,
    IoIosPeople,
    IoIosCheckmarkCircle,
    IoIosPause,
    IoIosCreate,
    IoIosArchive,
    IoIosRefresh,
    IoIosSearch,
    IoIosWarning,
    IoIosOptions,
    IoMdAdd,
    IoIosCloudUpload,
} from "react-icons/io";
import { FaUserCircle, FaFilter, FaTable } from "react-icons/fa";
import Select from "../../components/common/Select";
import Input from "../../components/common/Input";
import Table from "../../components/common/Table";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import styles from "./UserList.module.scss";
import { useUserStore } from "../../stores/admin/useUserStore";
import { apiRequest } from "../../utils/apiRequests";
import { getStorageUrl } from "../../config/api";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import ImportUsersModal from "../../components/common/ImportUsersModal";

const processAvatarUrl = (rawAvatarPath) => {
    if (!rawAvatarPath) return null;
    
    if (rawAvatarPath.startsWith('http://') || rawAvatarPath.startsWith('https://')) {
        return rawAvatarPath; 
    }
    
    return getStorageUrl(rawAvatarPath);
};

const debounce = (func, delay) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => func(...args), delay);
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

const FIXED_ROWS_PER_PAGE = 10;

const UserList = () => {
    const navigate = useNavigate();
    const { addNotification } = useOutletContext(); 
    
    const {
        users,
        pagination,
        demographics,
        filters,
        rowsPerPage,
        sortBy,
        setUsers,
        setPagination,
        setDemographics,
        setFilters,
        setRowsPerPage,
        setSortBy
    } = useUserStore();
    
    const [initialLoading, setInitialLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [demographicLoading, setDemographicLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [userToArchive, setUserToArchive] = useState(null);
    const [userToActivate, setUserToActivate] = useState(null);
    const [searchInput, setSearchInput] = useState(filters.search || "");
    const [showImportModal, setShowImportModal] = useState(false);

    const statusOptions = [
        { value: "active", label: "active", type: "status" },
        { value: "archived", label: "archived", type: "status" },
    ];

    const handleStatusSelect = useCallback((e) => {
        const value = e.target.value;
        setUsers([]); 
        setPagination({});
        setFilters({ ...filters, statuses: value ? [value] : [] });
    }, [setFilters, filters, setUsers, setPagination]);

    const columns = useMemo(() => [
        {
            Header: "ID",
            accessor: "id",
            sortable: true,
            Cell: ({ value }) => value,
        },
        {
            Header: "Avatar",
            accessor: "avatar",
            Cell: ({ row }) => {
                const avatarUrl = processAvatarUrl(row.profile?.avatar);

                return avatarUrl ? (
                    <div>
                        <img
                            src={avatarUrl}
                            alt="User avatar"
                            className={styles.avatar}
                            onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'block';
                            }}
                        />
                        <FaUserCircle 
                            className={styles.avatarFallback} 
                            style={{ display: 'none' }}
                        />
                    </div>
                ) : (
                    <FaUserCircle className={styles.avatarFallback} />
                );
            },
        },
        {
            Header: "Name",
            accessor: "name",
            sortable: true,
            Cell: ({ row }) =>
                row.profile?.first_name && row.profile?.last_name
                    ? `${row.profile.first_name} ${row.profile.last_name}`
                    : "N/A",
        },
        {
            Header: "Email",
            accessor: "email",
            sortable: true,
            Cell: ({ value }) => value || "N/A",
        },
        {
            Header: "Registration",
            accessor: "email_verified_at",
            sortable: true,
            Cell: ({ value }) => 
                value ? 
                    <span className={styles.verifiedTag}>
                        <IoIosCheckmarkCircle />
                        Verified
                    </span> 
                    : 
                    <span className={styles.notVerifiedTag}>
                        <IoIosWarning />
                        Not Verified
                    </span>,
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
                        <IoIosPause /> Archived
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
                            onClick={() => editUser(row.id)}
                            variant="outline-warning"
                            size="sm"
                            aria-label="Edit User"
                        >
                            <IoIosCreate />
                        </Button>
                        <span className={styles.tooltip}>Edit User</span>
                    </span>
                    {row.status === "active" ? (
                        <span className={styles.tooltipWrapper}>
                            <Button
                                onClick={() => openArchiveModal(row)}
                                variant="outline-error"
                                size="sm"
                                aria-label="Archive User"
                            >
                                <IoIosArchive />
                            </Button>
                            <span className={styles.tooltip}>
                                Archive User
                            </span>
                        </span>
                    ) : (
                        <span className={styles.tooltipWrapper}>
                            <Button
                                onClick={() => openActivateModal(row)}
                                variant="outline-success"
                                size="sm"
                                aria-label="Activate User"
                            >
                                <IoIosRefresh />
                            </Button>
                            <span className={styles.tooltip}>
                                Activate User
                            </span>
                        </span>
                    )}
                </div>
            ),
        },
    ], []);

    const renderUserDetails = useCallback((row) => (
        <div className={styles.userDetailsExpanded}>
            <div className={styles.detailGrid}>
                <div className={styles.detailItem}>
                    <strong>Username:</strong> 
                    <span>{row.profile?.username || 'N/A'}</span>
                </div>
                <div className={styles.detailItem}>
                    <strong>Gender:</strong> 
                    <span style={{ textTransform: 'capitalize' }}>{row.profile?.gender || 'N/A'}</span>
                </div>
                 <div className={styles.detailItem}>
                    <strong>University:</strong> 
                    <span style={{ textTransform: 'capitalize' }}>{row.profile?.university || 'N/A'}</span>
                </div>
                <div className={styles.detailItem}>
                    <strong>Bio:</strong> 
                    <span>{row.profile?.bio || 'No bio available'}</span>
                </div>
            </div>
        </div>
    ), []);

    const fetchDemographics = useCallback(async () => {
        setDemographicLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await apiRequest(
                "/api/admin/users/demographics",
                {},
                "get",
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (response.status === "success" && response.data) {
                setDemographics(response.data);
            } else {
                setDemographics({
                    total_students: 0,
                    total_active: 0,
                    total_archived: 0,
                });
            }
        } catch (err) {
            setDemographics({
                total_students: 0,
                total_active: 0,
                total_archived: 0,
            });
        } finally {
            setDemographicLoading(false);
        }
    }, [setDemographics]);

    const fetchUsers = useCallback(
        async (page = 1, filtersArg = filters, rows = FIXED_ROWS_PER_PAGE, sort = sortBy) => {
            setLoading(true);
            setError(null);
            try {
                const token = localStorage.getItem("token");
                const params = {
                    rows,
                    search: filtersArg.search,
                    status: filtersArg.statuses,
                    sort_by: sort ? sort.id : undefined,
                    sort_direction: sort ? sort.desc ? "desc" : "asc" : undefined,
                    page,
                };
                
                const response = await apiRequest(
                    "/api/admin/users",
                    params,
                    "get",
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                
                if (response.status === "success" && response.data) {
                    setUsers(response.data.users || []);
                    setPagination(response.data.pagination || {});
                    
                } else {
                    setUsers([]);
                    setPagination({});
                }
            } catch (err) {
                setUsers([]);
                setPagination({});
                setError(err.message || "Failed to fetch users");
            } finally {
                setLoading(false);
                setInitialLoading(false);
            }
        },
        [setUsers, setPagination, filters, sortBy]
    );

    const handlePageChange = useCallback((page) => {
        fetchUsers(page);
    }, [fetchUsers]);

    const handleSort = useCallback(
        (sort) => {
            setSortBy(sort);
            fetchUsers(1, filters, FIXED_ROWS_PER_PAGE, sort);
        },
        [fetchUsers, filters, setSortBy]
    );

    const debouncedSearch = useCallback(
        debounce((value) => {
            setUsers([]);
            setPagination({});
            setFilters({ ...filters, search: value });
        }, 500),
        [filters, setFilters, setUsers, setPagination]
    );

    const handleSearchChange = useCallback((e) => {
        const value = e.target.value;
        setSearchInput(value);
        debouncedSearch(value);
    }, [debouncedSearch]);

    const archiveUser = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            addNotification("error", "No authentication token found. Please log in.");
            navigate("/login");
            return;
        }
        
        if (!userToArchive?.id) {
            addNotification("error", "Invalid user data for deactivation");
            setShowModal(false);
            return;
        }
        
        try {
            await apiRequest(
                `/api/admin/users/${userToArchive.id}/archive`,
                {},
                "put",
                { headers: { Authorization: `Bearer ${token}` } }
            );

            addNotification("success", "User deactivated successfully!");
            
            setDemographics((prev) => ({
                ...prev,
                total_active: prev.total_active - 1,
                total_archived: prev.total_archived + 1,
            }));

            setShowModal(false);
            setUserToArchive(null);
            
            fetchUsers(pagination.current_page || 1);
            
        } catch (err) {
            addNotification("error", "Failed to deactivate user");
        }
    }, [
        userToArchive, 
        addNotification, 
        navigate, 
        fetchUsers,
        setDemographics,
        pagination
    ]);

    const activateUser = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            addNotification("error", "No authentication token found. Please log in.");
            navigate("/login");
            return;
        }
        
        if (!userToActivate?.id) {
            addNotification("error", "Invalid user data for activation");
            setShowModal(false);
            return;
        }
        
        try {
            await apiRequest(
                `/api/admin/users/${userToActivate.id}/activate`,
                {},
                "put",
                { headers: { Authorization: `Bearer ${token}` } }
            );

            addNotification("success", "User activated successfully!");

            setDemographics((prev) => ({
                ...prev,
                total_active: prev.total_active + 1,
                total_archived: prev.total_archived - 1,
            }));

            setShowModal(false);
            setUserToActivate(null);
            
            fetchUsers(pagination.current_page || 1);
            
        } catch (err) {
            addNotification("error", "Failed to activate user");
        }
    }, [
        userToActivate, 
        addNotification, 
        navigate, 
        fetchUsers,
        setDemographics,
        pagination
    ]);

    const openArchiveModal = useCallback((user) => {
        setUserToArchive(user);
        setShowModal(true);
    }, []);

    const openActivateModal = useCallback((user) => {
        setUserToActivate(user);
        setShowModal(true);
    }, []);

    const closeModal = useCallback(() => {
        setShowModal(false);
        setUserToActivate(null);
        setUserToArchive(null);
    }, []);

    const editUser = useCallback((userId) => {
        navigate(`/users/update/${userId}`);
    }, [navigate]);

    const openImportModal = useCallback(() => {
        setShowImportModal(true);
    }, []);

    const closeImportModal = useCallback(() => {
        setShowImportModal(false);
    }, []);

    const handleImportSuccess = useCallback(() => {
        fetchUsers(1, filters, FIXED_ROWS_PER_PAGE, sortBy);
        fetchDemographics();
    }, [fetchUsers, filters, sortBy, fetchDemographics]);

    const handleResetFilters = useCallback(() => {
        const resetFilters = { search: "", statuses: [] };
        setFilters(resetFilters);
        setSearchInput("");
        setSortBy(null);
        setUsers([]);
        setPagination({});
    }, [setFilters, setSortBy, setUsers, setPagination]);

    const demographicCards = useMemo(() => (
        <>
            <DemographicCard
                title="Students"
                value={demographics.total_students}
                icon={IoIosPeople}
                isLoading={demographicLoading}
                description="Enrolled student accounts"
            />
            <DemographicCard
                title="Active Students"
                value={demographics.total_active}
                icon={IoIosCheckmarkCircle}
                isLoading={demographicLoading}
                description="Currently active accounts"
            />
            <DemographicCard
                title="Archived Students"
                value={demographics.total_archived}
                icon={IoIosPause}
                isLoading={demographicLoading}
                description="Currently archived accounts"
            />
        </>
    ), [
        demographics.total_students,
        demographics.total_active,
        demographics.total_archived,
        demographicLoading
    ]);

    useEffect(() => {
        if (demographics.total_students === 0) {
            fetchDemographics();
        }
    }, [fetchDemographics, demographics.total_students]);

    useEffect(() => {
        if (rowsPerPage !== FIXED_ROWS_PER_PAGE) {
            setRowsPerPage(FIXED_ROWS_PER_PAGE);
        }
        
        const hasActiveFilters = filters.search  || filters.statuses.length > 0 || sortBy;
        const isInitialLoad = !pagination.hasOwnProperty('total');
        
        if (isInitialLoad || hasActiveFilters) {
            fetchUsers(1, filters, FIXED_ROWS_PER_PAGE, sortBy);
        }
    }, [filters, sortBy, fetchUsers, setRowsPerPage, rowsPerPage]);

    if (initialLoading) {
        return (
            <div className={styles.loadingContainer}>
                <div className={styles.loadingContent}>
                    <Spinner size="large" />
                    <h2>Loading Student Management</h2>
                    <p>Please wait while we fetch the student data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.userListContainer}>

            <div className={styles.headerContainer}>
                <h2>Student Management</h2>
                <div className={styles.headerActions}>
                    <Button
                        variant="primary"
                        as={Link}
                        to="/users/create"
                        hoverEffect="shine"
                    >
                        <IoMdAdd />
                        Add New Student
                    </Button>
                    <Button
                        variant="outline"
                        onClick={openImportModal}
                        hoverEffect="shine"
                    >
                        <IoIosCloudUpload />
                        Import Excel
                    </Button>
                    <Button 
                        variant="outline"
                        onClick={() => {
                            setLoading(true);
                            setInitialLoading(true);
                            fetchUsers(pagination.current_page || 1);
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
                    <h3><FaFilter /> Filter Students</h3>
                    <div className={styles.row}>
                        <Input
                            type="text"
                            id="search"
                            value={searchInput}
                            onChange={handleSearchChange}
                            placeholder="Search by name or email..."
                            icon={<IoIosSearch />}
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
                <h3><FaTable /> Student List</h3>
                {loading ? (
                    <div className={styles.loadingContainer}>
                        <Spinner size="large" />
                        <p>Loading students...</p>
                    </div>
                ) : users.length === 0 ? (
                    <div className={styles.noResults}>
                        <IoIosWarning />
                        <p>{pagination.hasOwnProperty('total') ? 'No students found matching your filters.' : 'No students in the system.'}</p>
                    </div>
                ) : (
                    <Table
                        columns={columns}
                        data={users}
                        noDataMessage="No students found matching your filters."
                        sortBy={sortBy}
                        onSort={handleSort}
                        renderRowDetails={renderUserDetails}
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
                                : "Page 0 of 0"}
                        </span>
                        <div className={styles.paginationButtons}>
                            <Button
                                onClick={() => handlePageChange(pagination.current_page - 1)}
                                variant="outline"
                                disabled={pagination.current_page <= 1}
                                size="sm"
                            >
                                <IoIosArrowBack />
                            </Button>
                            {pagination.total_pages > 0 && (
                                <div className={styles.pageNumbers}>
                                    {[...Array(pagination.total_pages)].map((_, index) => {
                                        const pageNumber = index + 1;
                                        if (
                                            pageNumber === 1 ||
                                            pageNumber === pagination.total_pages ||
                                            (pageNumber >= pagination.current_page - 1 && 
                                            pageNumber <= pagination.current_page + 1)
                                        ) {
                                            return (
                                                <Button
                                                    key={pageNumber}
                                                    onClick={() => handlePageChange(pageNumber)}
                                                    variant={pageNumber === pagination.current_page ? "primary" : "outline"}
                                                    size="sm"
                                                >
                                                    {pageNumber}
                                                </Button>
                                            );
                                        } else if (
                                            (pageNumber === 2 && pagination.current_page > 3) ||
                                            (pageNumber === pagination.total_pages - 1 && 
                                            pagination.current_page < pagination.total_pages - 2)
                                        ) {
                                            return <span key={pageNumber} className={styles.pageDots}>...</span>;
                                        } else {
                                            return null;
                                        }
                                    })}
                                </div>
                            )}
                            <Button
                                onClick={() => handlePageChange(pagination.current_page + 1)}
                                variant="outline"
                                disabled={
                                    pagination.current_page >= pagination.total_pages ||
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
                title={userToActivate ? "Activate Student" : "Archive Student"}
                message={
                    userToActivate 
                        ? `Are you sure you want to activate student ${userToActivate?.profile?.first_name} ${userToActivate?.profile?.last_name}?`
                        : `Are you sure you want to archive student ${userToArchive?.profile?.first_name} ${userToArchive?.profile?.last_name}?`
                }
                icon={<IoIosWarning />}
                iconColor="warning"
                confirmText="Confirm"
                cancelText="Cancel"
                confirmVariant={userToActivate ? "success" : "error"}
                confirmIcon={userToActivate ? <IoIosRefresh /> : <IoIosArchive />}
                onConfirm={userToActivate ? activateUser : archiveUser}
                onCancel={closeModal}
                isLoading={loading}
            />

            <ImportUsersModal 
                isOpen={showImportModal} 
                onClose={closeImportModal} 
                onSuccess={handleImportSuccess}
                addNotification={addNotification}
            />
        </div>
    );
};

export default memo(UserList);