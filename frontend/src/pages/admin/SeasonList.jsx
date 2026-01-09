import React, { useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import styles from "./SeasonList.module.scss";
import Button from "../../components/common/Button";
import Table from "../../components/common/Table";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Spinner from "../../components/common/Spinner";
import { IoIosSearch, IoMdAdd, IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import { useSeasonStore } from "../../stores/useSeasonStore";
import { apiRequest } from "../../utils/apiRequests";

const SeasonList = () => {
  const {
    seasons,
    pagination,
    filters,
    rowsPerPage,
    sortBy,
    loading,
    setSeasons,
    setPagination,
    setFilters,
    setRowsPerPage,
    setSortBy,
    setLoading,
  } = useSeasonStore();

  const columns = useMemo(() => [
    { Header: "ID", accessor: "id", sortable: true },
    { Header: "Name", accessor: "name", sortable: true },
    { Header: "Starts", accessor: "starts_at", sortable: true },
    { Header: "Ends", accessor: "ends_at", sortable: true },
    { Header: "Status", accessor: "status_display", sortable: false },
    {
      Header: "Action",
      accessor: "action",
      Cell: ({ row }) => (
        <Link to={`/seasons/update/${row.id}`}>
          <Button size="sm" variant="outline-warning">Edit</Button>
        </Link>
      )
    },
  ], []);

  const fetchSeasons = useCallback(async (page = 1, filtersArg = filters, rows = rowsPerPage, sort = sortBy) => {
    setLoading(true);
    try {
      const params = {
        rows,
        search: filtersArg.search,
        status: filtersArg.statuses,
        sort_by: sort?.id,
        sort_direction: sort?.desc ? 'desc' : 'asc',
        page,
      };
      const res = await apiRequest('/api/admin/seasons', params, 'get');
      if (res.status === 'success' && res.data) {
        setSeasons(res.data.seasons || []);
        setPagination(res.data.pagination || {});
      } else {
        setSeasons([]);
        setPagination({});
      }
    } finally {
      setLoading(false);
    }
  }, [filters, rowsPerPage, sortBy, setLoading, setSeasons, setPagination]);

  useEffect(() => {
    fetchSeasons(1, filters, rowsPerPage, sortBy);
  }, []);

  const handleSort = useCallback((sort) => {
    setSortBy(sort);
    fetchSeasons(1, filters, rowsPerPage, sort);
  }, [fetchSeasons, filters, rowsPerPage, setSortBy]);

  const statusOptions = [
    { value: "active", label: "Active" },
    { value: "upcoming", label: "Upcoming" },
    { value: "ended", label: "Ended" },
  ];

  return (
    <div className={styles.seasonListContainer}>
      <div className={styles.headerContainer}>
        <h2>Season Management</h2>
        <div className={styles.headerActions}>
          <Button variant="primary" as={Link} to="/seasons/create">
            <IoMdAdd /> Add Season
          </Button>
        </div>
      </div>

      <div className={styles.filterContainer}>
        <div className={styles.col}>
          <h3>Filter Seasons</h3>
          <div className={styles.row}>
            <Input
              type="text"
              id="search"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search by name..."
              icon={<IoIosSearch />}
            />
            <Select
              id="status"
              value={(filters.statuses && filters.statuses[0]) || ""}
              onChange={(e) => setFilters({ ...filters, statuses: e.target.value ? [e.target.value] : [] })}
              options={statusOptions}
              placeholder="Filter by status"
            />
            <Button onClick={() => { setFilters({ search: "", statuses: [] }); fetchSeasons(1, { search: "", statuses: [] }, rowsPerPage, sortBy); }}>Reset</Button>
          </div>
        </div>
      </div>

      <div className={styles.tableContainer}>
        <h3>Seasons</h3>
        {loading ? (
          <div className={styles.loadingContainer}><Spinner size="large" /><p>Loading seasons...</p></div>
        ) : seasons.length === 0 ? (
          <div className={styles.noResults}><p>No seasons found.</p></div>
        ) : (
          <Table columns={columns} data={seasons} onSort={handleSort} sortBy={sortBy} />
        )}
      </div>

      <div className={styles.pagination}>
        <div className={styles.paginationControls}>
          <div className={styles.paginationRows}>
            <span>Rows per page:</span>
            <Select
              id="rowsPerPage"
              value={String(rowsPerPage)}
              onChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); fetchSeasons(1, filters, parseInt(e.target.value, 10), sortBy); }}
              options={[{ value: "10", label: "10" }, { value: "20", label: "20" }, { value: "50", label: "50" }]}
              placeholder="Rows per page"
            />
          </div>
          <div className={styles.paginationPages}>
            <span className={styles.paginationInfo}>
              {pagination.current_page && pagination.total_pages ? `Page ${pagination.current_page} of ${pagination.total_pages}` : "Page 0 of 0"}
            </span>
            <div className={styles.paginationButtons}>
              <Button onClick={() => fetchSeasons((pagination.current_page || 1) - 1)} variant="outline" disabled={(pagination.current_page || 1) <= 1} size="sm"><IoIosArrowBack /></Button>
              <Button onClick={() => fetchSeasons((pagination.current_page || 1) + 1)} variant="outline" disabled={(pagination.current_page || 1) >= (pagination.total_pages || 1)} size="sm"><IoIosArrowForward /></Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeasonList;


