import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  IoIosSearch,
  IoIosOptions,
  IoIosList,
} from "react-icons/io";
import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import ProblemCard from "../../components/ProblemCard";
import ModuleLoader from "../../components/common/ModuleLoader";
import Pagination from "../../components/common/Pagination";
import styles from "./Progressive.module.scss";
import { useAuth } from "../../contexts/AuthContext";
import { apiRequest } from "../../utils/apiRequests";

const Progressive = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { token } = useAuth();
    const [problems, setProblems] = useState([]);
    const [pagination, setPagination] = useState({ current_page: 1, total_pages: 1 });
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [progressLoading, setProgressLoading] = useState(true);
    const [error, setError] = useState(null);
    
    const searchTimeoutRef = useRef(null);

    const [filters, setFilters] = useState({
        search: "",
        difficulties: [],
        tags: [],
        statuses: [],
    });
    const [progressData, setProgressData] = useState({
        solved: 0,
        attempted: 0,
        not_attempted: 0,
        total: 0,
    });

    const difficultyOptions = useMemo(() => [
        { value: "Easy", label: "Easy", type: "difficulty" },
        { value: "Medium", label: "Medium", type: "difficulty" },
        { value: "Hard", label: "Hard", type: "difficulty" },
    ], []);

    const statusOptions = useMemo(() => [
        { value: "Solved", label: "Solved", type: "status" },
        { value: "Attempted", label: "Attempted", type: "status" },
        { value: "Not Attempted", label: "Not Attempted", type: "status" },
    ], []);

    const [tagOptions, setTagOptions] = useState([]);

    ChartJS.register(ArcElement, Tooltip, Legend);

    const chartData = useMemo(() => ({
        labels: ["Solved", "Attempted", "Not Attempted"],
        datasets: [
            {
                data:
                    progressData.total > 0
                        ? [
                              progressData.solved,
                              progressData.attempted,
                              progressData.not_attempted,
                          ]
                        : [0, 0, 1],
                backgroundColor: ["#e53e3e", "#ffc107", "#a0aec0"],
                borderWidth: 0,
                hoverOffset: 5,
            },
        ],
    }), [progressData.total, progressData.solved, progressData.attempted, progressData.not_attempted]);

    const chartOptions = useMemo(() => ({
        cutout: "75%",
        plugins: {
            legend: { display: false },
            tooltip: {
                enabled: false,
                backgroundColor: "#334155",
                titleColor: "#f3f4f6",
                bodyColor: "#f3f4f6",
                titleFont: {
                    size: 14,
                    family: "'Inter', sans-serif",
                    weight: 600,
                },
                bodyFont: { size: 12, family: "'Inter', sans-serif" },
                padding: 12,
                cornerRadius: 8,
                boxPadding: 6,
                usePointStyle: true,
                position: "nearest",
                external: function (context) {
                    const { chart, tooltip } = context;
                    let tooltipEl =
                        document.getElementById("chartjs-tooltip");

                    if (!tooltipEl) {
                        const div = document.createElement("div");
                        div.id = "chartjs-tooltip";
                        div.style.opacity = 0;
                        div.style.pointerEvents = "none";
                        div.style.position = "absolute";
                        div.style.transform = "translate(-50%, 0)";
                        div.style.transition = "all .1s ease";
                        div.style.zIndex = 10;

                        const table = document.createElement("table");
                        table.style.margin = "0px";

                        div.appendChild(table);
                        chart.canvas.parentNode.appendChild(div);
                        
                        tooltipEl = document.getElementById("chartjs-tooltip");
                    }

                    if (tooltip.opacity === 0) {
                        tooltipEl.style.opacity = 0;
                        return;
                    }

                    if (tooltip.body) {
                        const titleLines = tooltip.title || [];
                        const bodyLines = tooltip.body.map((b) => b.lines);

                        const tableHead = document.createElement("thead");

                        titleLines.forEach((title) => {
                            const tr = document.createElement("tr");
                            tr.style.borderWidth = 0;

                            const th = document.createElement("th");
                            th.style.borderWidth = 0;
                            th.style.fontFamily = "'Inter', sans-serif";
                            th.style.fontSize = "14px";
                            th.style.fontWeight = "600";
                            th.style.color = "#f3f4f6";
                            const text = document.createTextNode(title);

                            th.appendChild(text);
                            tr.appendChild(th);
                            tableHead.appendChild(tr);
                        });

                        const tableBody = document.createElement("tbody");
                        bodyLines.forEach((body, i) => {
                            const tr = document.createElement("tr");
                            tr.style.backgroundColor = "inherit";
                            tr.style.borderWidth = 0;

                            const td = document.createElement("td");
                            td.style.borderWidth = 0;
                            td.style.fontFamily = "'Inter', sans-serif";
                            td.style.fontSize = "12px";
                            td.style.color = "#f3f4f6";
                            td.style.padding = "8px";

                            const text = document.createTextNode(body);

                            td.appendChild(text);
                            tr.appendChild(td);
                            tableBody.appendChild(tr);
                        });

                        const tableRoot = tooltipEl.querySelector("table");

                        while (tableRoot.firstChild) {
                            tableRoot.firstChild.remove();
                        }

                        tableRoot.appendChild(tableHead);
                        tableRoot.appendChild(tableBody);
                    }

                    const { offsetLeft: positionX, offsetTop: positionY } =
                        chart.canvas;

                    tooltipEl.style.opacity = 1;
                    tooltipEl.style.left = positionX + tooltip.caretX + "px";
                    tooltipEl.style.top =
                        positionY + tooltip.caretY - 20 + "px";
                    tooltipEl.style.padding =
                        tooltip.options.padding +
                        "px " +
                        tooltip.options.padding +
                        "px";
                    tooltipEl.style.backgroundColor = "#334155";
                    tooltipEl.style.borderRadius = "8px";
                    tooltipEl.style.boxShadow =
                        "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)";
                },
                callbacks: {
                    label: function (context) {
                        const label = context.label || "";
                        const value = context.raw || 0;
                        const total = context.dataset.data.reduce(
                            (a, b) => a + b,
                            0
                        );
                        const percentage =
                            total > 0 ? Math.round((value / total) * 100) : 0;
                        return `${label}: ${value} (${percentage}%)`;
                    },
                },
            },
        },
        maintainAspectRatio: false,
        animation: {
            animateScale: true,
            animateRotate: true,
            duration: 800,
            easing: "easeOutCirc",
        },
    }), []);

    useEffect(() => {
        const fetchTags = async () => {
            try {
                const headers = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
                const response = await apiRequest('/api/student/problems', {
                    rows: 1000,
                }, 'get', headers);
                const data = response?.data || response;
                const allTags = [
                    ...new Set(
                        (Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : [])).flatMap(
                            (problem) => problem.tags || []
                        )
                    ),
                ];
                setTagOptions(
                    allTags.map((tag) => ({
                        value: tag,
                        label: tag,
                        type: "tag",
                    }))
                );
            } catch (err) {
                if (err.response?.status === 401) {
                    navigate("/login");
                }
            }
        };
        fetchTags();
    }, [navigate, token]);

    const fetchProgress = useCallback(async () => {
        setProgressLoading(true);
        try {
            const headers = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
            const response = await apiRequest('/api/student/problems/progress', {}, 'get', headers);
            const data = response?.progress || response?.data || response;
            setProgressData({
                solved: data?.solved || 0,
                attempted: data?.attempted || 0,
                not_attempted: data?.not_attempted || 0,
                total: data?.total || 0,
            });
        } catch (err) {
            if (err.response?.status === 401) {
                setError("You are not authorized. Please log in.");
                navigate("/login");
            } else {
                setError("Something went wrong while fetching progress data");
            }
        } finally {
            setProgressLoading(false);
        }
    }, [navigate, token]);

    const fetchProblems = useCallback(
        async (
            page = 1,
            filtersArg,
            rows = 10
        ) => {
            setLoading(true);
            setError(null);
            
            const params = {
                page,
                difficulty: filtersArg?.difficulties || [],
                tags: filtersArg?.tags || [],
                progress_status: filtersArg?.statuses || [],
                search: filtersArg?.search || "",
                rows,
            };
            
            try {
                const headers = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
                const response = await apiRequest('/api/student/problems', params, 'get', headers);
                const data = response?.data || response;
                setProblems(Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));
                setPagination(data?.meta?.pagination || {});
            } catch (err) {
                if (err.response?.status === 401) {
                    setError("You are not authorized. Please log in.");
                    navigate("/login");
                } else {
                    setError("Something went wrong while fetching problems");
                }
            } finally {
                setLoading(false);
                setInitialLoading(false);
            }
        },
        [navigate, token]
    );

    useEffect(() => {
        fetchProblems(1, filters, 10);
        fetchProgress();
    }, [fetchProblems, fetchProgress, location.key]); 

    const handlePageChange = (page) => {
        fetchProblems(page, filters, 10);
    };

    const handleFilterChange = (type, values) => {
        const newFilters = { ...filters, [type]: values || [] };
        setFilters(newFilters);
        fetchProblems(1, newFilters, 10);
    };

    const handleSearchChange = (e) => {
        const searchValue = e.target.value;
        
        setFilters((prev) => ({
            ...prev, 
            search: searchValue
        }));
        
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            fetchProblems(
                1,
                { ...filters, search: searchValue },
                10
            );
        }, 500); 
    };

    const handleResetFilters = () => {
        const resetFilters = {
            search: "",
            difficulties: [],
            tags: [],
            statuses: [],
        };
        setFilters(resetFilters);
        fetchProblems(1, resetFilters, 10);
    };

    const hasActiveFilters = useMemo(() => 
        filters.search ||
        filters.difficulties.length > 0 ||
        filters.tags.length > 0 ||
        filters.statuses.length > 0,
    [filters]);

    if (initialLoading) {
        return <ModuleLoader title="Loading Problems" message="Please wait while we fetch the problems..." />;
    }

    return (
        <div className={styles.problemListContainer}>
            <div className={styles.headerContainer}>
                <h1>Problem List</h1>
            </div>

            {error && <p className={styles.error}>{error}</p>}

            <div className={styles.contentContainer}>
                <div className={styles.tableContainer}>
                    <div className={styles.tableContentContainer}>
                        <div className={styles.filterContainer}>
                            <div className={styles.col}>
                                <div className={styles.filterHeader}>
                                    <h3>Filters</h3>
                                </div>
                                <div className={styles.row}>
                                    <div className={styles.searchInputWrapper}>
                                        <IoIosSearch
                                            className={styles.searchIcon}
                                        />
                                        <Input
                                            type="text"
                                            id="search"
                                            value={filters.search}
                                            onChange={handleSearchChange}
                                            placeholder="Search problems..."
                                            floatingLabel
                                            className={styles.searchInput}
                                        />
                                    </div>
                                    <Select
                                        id="difficulty-select"
                                        options={difficultyOptions}
                                        value={filters.difficulties.length > 0 ? filters.difficulties[0] : ""}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            const newDifficulties = value ? [value] : [];
                                            handleFilterChange("difficulties", newDifficulties);
                                        }}
                                        placeholder="Select difficulty"
                                        floatingLabel
                                    />
                                    <Select
                                        id="status-select"
                                        options={statusOptions}
                                        value={filters.statuses.length > 0 ? filters.statuses[0] : ""}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            const newStatuses = value ? [value] : [];
                                            handleFilterChange("statuses", newStatuses);
                                        }}
                                        placeholder="Select status"
                                        floatingLabel
                                    />
                                    <div className={styles.resetBtnWrapper}>
                                        <Button
                                            onClick={handleResetFilters}
                                            disabled={!hasActiveFilters}
                                        >
                                            <IoIosOptions /> Reset
                                        </Button>
                                    </div>
                                </div>
                                <div className={styles.tagSelector}>
                                    <div className={styles.tagSelectorLabel}>Tags:</div>
                                    <div className={styles.tagButtons}>
                                        {tagOptions.map((tag) => (
                                            <button
                                                key={tag.value}
                                                type="button"
                                                className={`${styles.tagButton} ${
                                                    filters.tags.includes(tag.value) ? styles.tagButtonActive : ''
                                                }`}
                                                onClick={() => {
                                                    const newTags = filters.tags.includes(tag.value)
                                                        ? filters.tags.filter(t => t !== tag.value)
                                                        : [...filters.tags, tag.value];
                                                    handleFilterChange("tags", newTags);
                                                }}
                                            >
                                                {tag.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        {loading ? (
                            <div className={styles.loadingContainer}>
                                <Spinner size="large" label="Loading problems..." centered />
                            </div>
                        ) : problems.length === 0 ? (
                            <div className={styles.emptyStateContainer}>
                                <div className={styles.emptyStateIcon}>
                                    <IoIosList />
                                </div>
                                <h3>No problems found</h3>
                                <p>
                                    {hasActiveFilters 
                                        ? "Try adjusting your filters or search criteria to see more results." 
                                        : "There are currently no problems available. Please check back later."}
                                </p>
                                {hasActiveFilters && (
                                    <Button 
                                        onClick={handleResetFilters}
                                        variant="primary"
                                    >
                                        Clear Filters
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <div className={styles.problemsGrid}>
                                {problems.map((problem) => (
                                    <ProblemCard
                                        key={problem.id}
                                        id={problem.id}
                                        title={problem.title}
                                        difficulty={problem.difficulty}
                                        progress_status={problem.progress_status || "Not Attempted"}
                                        tags={problem.tags || []}
                                        submission_count={problem.submission_count || 0}
                                        success_rate={problem.success_rate || 0}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    <Pagination
                        currentPage={pagination.current_page || 1}
                        totalPages={pagination.total_pages || 1}
                        onPageChange={handlePageChange}
                        hasMorePages={pagination.has_more_pages || false}
                    />
                </div>

                <div className={styles.chartContainer}>
                    <h3>Progress Dashboard</h3>
                    {progressLoading ? (
                        <div className={styles.progressLoading}>
                            <ModuleLoader 
                                title="Loading Progress" 
                                message="Analyzing your progress data..."
                                spinnerSize="medium"
                            />
                        </div>
                    ) : (
                        <>
                            <div className={styles.chartWrapper}>
                                <Doughnut
                                    data={chartData}
                                    options={chartOptions}
                                    className={styles.progressChart}
                                />
                                <div className={styles.chartLabel}>
                                    {progressData.total > 0
                                        ? `${Math.round(
                                              (progressData.solved /
                                                  progressData.total) *
                                                  100
                                          )}%`
                                        : "0%"}
                                </div>
                            </div>
                            <div className={styles.chartDescription}>
                                <div className={styles.chartLegend}>
                                    <div className={styles.legendItem}>
                                        <span
                                            className={`${styles.legendColor} ${styles.solvedColor}`}
                                        ></span>
                                        <span>
                                            Solved: {progressData.solved}
                                        </span>
                                    </div>
                                    <div className={styles.legendItem}>
                                        <span
                                            className={`${styles.legendColor} ${styles.attemptedColor}`}
                                        ></span>
                                        <span>
                                            Attempted: {progressData.attempted}
                                        </span>
                                    </div>
                                    <div className={styles.legendItem}>
                                        <span
                                            className={`${styles.legendColor} ${styles.notAttemptedColor}`}
                                        ></span>
                                        <span>
                                            Not Attempted:{" "}
                                            {progressData.not_attempted}
                                        </span>
                                    </div>
                                </div>
                                <div className={styles.totalProblems}>
                                    Total Problems: {progressData.total}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Progressive;