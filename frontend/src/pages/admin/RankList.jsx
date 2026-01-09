import React, { useEffect, useState, useCallback, useMemo, memo } from "react";
import { useNavigate, Link, useOutletContext } from "react-router-dom";
import {
    IoIosTrophy,
    IoIosWarning,
    IoIosRefresh,
    IoIosSearch,
    IoIosOptions,
    IoIosInformationCircle,
    IoMdAdd,
    IoIosCreate,
    IoIosTrash,
    IoIosReorder,
} from "react-icons/io";
import { FaFilter } from "react-icons/fa";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import Select from "../../components/common/Select";
import styles from "./RankList.module.scss";
import { apiRequest } from "../../utils/apiRequests";
import { useRankStore } from "../../stores/admin/useRankStore";
import { getStorageUrl } from "../../config/api";

const debounce = (func, delay) => {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => func.apply(this, args), delay);
  };
};

const SortableRankItem = ({ rank, onEdit, onDelete, isHighestRank }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: rank.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };
    
    const iconUrl = rank.icon ? getStorageUrl(rank.icon) : null;

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={styles.rankListItem}
            {...attributes}
        >
            <div className={styles.rankItemContent}>
                <div className={styles.rankInfo}>
                    <div className={styles.dragHandle} {...listeners} title="Drag to reorder">
                        <IoIosReorder />
                    </div>
                    <div className={styles.orderNumber}>{rank.order}</div>
                    <div className={styles.rankIcon} style={{ backgroundColor: rank.color + '20', borderColor: rank.color }}>
                        {iconUrl ? (
                            <img 
                                src={iconUrl}
                                alt={rank.title} 
                                className={styles.iconImage} 
                            />
                        ) : (
                            <IoIosTrophy className={styles.defaultIcon} style={{ color: rank.color }} />
                        )}
                    </div>
                    <div className={styles.rankDetails}>
                        <h4 className={styles.rankTitle} style={{ color: rank.color }}>{rank.title}</h4>
                    </div>
                </div>
                <div className={styles.rankActions}>
                    <Button
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit(rank.id);
                        }}
                        variant="outline"
                        size="sm"
                        hoverEffect="standard"
                        title="Edit Rank"
                    >
                        <IoIosCreate />
                    </Button>
                    {isHighestRank && (
                        <Button
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(rank);
                            }}
                            variant="outline"
                            size="sm"
                            hoverEffect="standard"
                            title="Delete Rank"
                        >
                            <IoIosTrash />
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
};

const RankList = () => {
    const navigate = useNavigate();
    const { addNotification } = useOutletContext();

    const {
        ranks,
        filters,
        sortBy,
        setRanks,
        setFilters,
        setSortBy,
    } = useRankStore();
    
    const [initialLoading, setInitialLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [rankToDelete, setRankToDelete] = useState(null);
    const [searchInput, setSearchInput] = useState(filters.search || "");
    const [orderFilter, setOrderFilter] = useState("desc");
    
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const fetchRanks = useCallback(
        async (filtersArg = filters, sort = sortBy, order = orderFilter) => {
            setLoading(true);
            setError(null);
            try {
                const token = localStorage.getItem("token");
                const params = {
                    search: filtersArg.search,
                    sort_by: sort?.id,
                    sort_direction: sort ? sort.desc ? "desc" : "asc" : undefined,
                    order_by: "order",
                    order_direction: order,
                };
                
                const response = await apiRequest(
                    "/api/admin/ranks",
                    params,
                    "get",
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                
                if (response.status === "success" && response.data) {
                    setRanks(response.data.ranks || []);
                } else {
                    setRanks([]);
                }
            } catch (err) {
                setRanks([]);
                setError(err.message || "Failed to fetch ranks");
                console.error("Failed to fetch ranks:", err);
                addNotification("error", "Failed to fetch ranks.");
            } finally {
                setLoading(false);
                setInitialLoading(false);
            }
        },
        [setRanks, filters, sortBy, orderFilter, addNotification]
    );

    const handleSort = useCallback(
        (sort) => {
            setSortBy(sort);
            fetchRanks(filters, sort, orderFilter);
        },
        [fetchRanks, filters, setSortBy, orderFilter]
    );

    const debouncedSearch = useCallback(
        debounce((value) => {
            setFilters({ ...filters, search: value });
        }, 500),
        [filters, setFilters]
    );

    const handleSearchChange = useCallback((e) => {
        const value = e.target.value;
        setSearchInput(value);
        debouncedSearch(value);
    }, [debouncedSearch]);

    const handleOrderFilterChange = useCallback((newOrder) => {
        setOrderFilter(newOrder);
        fetchRanks(filters, sortBy, newOrder);
    }, [fetchRanks, filters, sortBy]);

    const deleteRank = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            addNotification("error", "No authentication token found. Please log in.");
            navigate("/login");
            return;
        }
        
        if (!rankToDelete?.id) {
            addNotification("error", "Invalid rank data for deletion");
            setShowModal(false);
            return;
        }

        const currentHighestRank = ranks.length > 0 ? ranks.reduce((max, rank) => 
            rank.order > max.order ? rank : max
        ) : null;
        
        if (ranks.length < 2) {
            addNotification("error", "Cannot delete rank. There must be at least 2 ranks in the system.");
            setShowModal(false);
            return;
        }
        
        if (!currentHighestRank || rankToDelete.id !== currentHighestRank.id) {
            addNotification("error", "Only the highest rank can be deleted");
            setShowModal(false);
            return;
        }
        
        try {
            setShowModal(false);
            setRankToDelete(null);

            await apiRequest(
                `/api/admin/ranks/${rankToDelete.id}`,
                {},
                "delete",
                { headers: { Authorization: `Bearer ${token}` } }
            );

            addNotification("success", "Rank deleted successfully!");
            fetchRanks();
        } catch (err) {
            console.error("Failed to delete rank:", err);
            addNotification("error", "Failed to delete rank");
        }
    }, [rankToDelete, addNotification, navigate, ranks, fetchRanks]);

    const openDeleteModal = useCallback((rank) => {
        const currentHighestRank = ranks.length > 0 ? ranks.reduce((max, r) => r.order > max.order ? r : max) : null;
        
        if (ranks.length < 2) {
            addNotification("error", "Cannot delete rank. At least 2 ranks must exist.");
            return;
        }
        
        if (!currentHighestRank || rank.id !== currentHighestRank.id) {
             addNotification("error", "Only the highest rank can be deleted.");
             return;
        }
        
        setRankToDelete(rank);
        setShowModal(true);
    }, [ranks, addNotification]);

    const closeModal = useCallback(() => {
        setShowModal(false);
        setRankToDelete(null);
    }, []);

    const editRank = useCallback((rankId) => {
        navigate(`/ranks/update/${rankId}`);
    }, [navigate]);

    const handleResetFilters = useCallback(() => {
        const resetFilters = { search: "" };
        setFilters(resetFilters);
        setSearchInput("");
        setSortBy(null);
        setOrderFilter("desc");
        
        setRanks([]);
        fetchRanks(resetFilters, null, "desc");
    }, [fetchRanks, setFilters, setSortBy, setRanks]);

    const handleDragEnd = useCallback(async (event) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            const oldIndex = ranks.findIndex(rank => rank.id === active.id);
            const newIndex = ranks.findIndex(rank => rank.id === over.id);

            const newRanks = arrayMove(ranks, oldIndex, newIndex);
            
            const updatedRanks = newRanks.map((rank, index) => ({
                ...rank,
                order: newRanks.length - index
            }));

            setRanks(updatedRanks);

            try {
                const token = localStorage.getItem("token");
                await apiRequest(
                    "/api/admin/ranks/reorder",
                    { ranks: updatedRanks.map(rank => ({ id: rank.id, order: rank.order })) },
                    "post",
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                addNotification("success", "Rank order updated successfully!");
            } catch (err) {
                setRanks(ranks);
                console.error("Failed to update rank order:", err);
                addNotification("error", "Failed to update rank order");
            }
        }
    }, [ranks, setRanks, addNotification]);

    const rankListItems = useMemo(() => {
        const highestRank = ranks.length > 0 ? ranks.reduce((max, rank) => 
            rank.order > max.order ? rank : max
        ) : null;
        
        const canDelete = ranks.length > 2;
        
        return ranks.map((rank) => {
            const isHighestRank = highestRank && rank.id === highestRank.id;
            const showDeleteButton = canDelete && isHighestRank;
            
            return (
                <SortableRankItem
                    key={rank.id}
                    rank={rank}
                    onEdit={editRank}
                    onDelete={openDeleteModal}
                    isHighestRank={showDeleteButton}
                />
            );
        });
    }, [ranks, editRank, openDeleteModal]);

    useEffect(() => {
        const hasActiveFilters = filters.search || sortBy;
        
        const shouldFetch = (ranks.length === 0) || hasActiveFilters;
        
        if (shouldFetch) {
            fetchRanks(filters, sortBy, orderFilter);
        }
    }, [filters, sortBy, orderFilter, fetchRanks, ranks.length]);

    if (initialLoading) {
        return (
            <div className={styles.loadingContainer}>
                <div className={styles.loadingContent}>
                    <Spinner size="large" />
                    <h2>Loading Rank Management</h2>
                    <p>Please wait while we fetch the rank data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.rankListContainer}>
            <div className={styles.headerContainer}>
                <h2>Rank Management</h2>
                <div className={styles.headerActions}>
                    <Button
                        variant="primary"
                        as={Link}
                        to="/ranks/create"
                        hoverEffect="shine"
                    >
                        <IoMdAdd />
                        Add New Rank
                    </Button>
                    <Button 
                        variant="outline"
                        onClick={() => {
                            setLoading(true);
                            setInitialLoading(true);
                            fetchRanks();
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

            <div className={styles.infoBox}>
                <IoIosInformationCircle />
                <div className={styles.infoContent}>
                    <h4>Rank Management Rules</h4>
                    <ul>
                        <li>New ranks can only be added at the top of the hierarchy</li>
                        <li>Only the highest rank can be deleted (when there are 2+ ranks)</li>
                        <li>When the highest rank is deleted, users in that rank will be moved to the next lower rank</li>
                        <li>At least 2 ranks must exist in the system at all times</li>
                        <li>Users stay at their position (order number) when ranks are reordered</li>
                    </ul>
                </div>
            </div>

            <div className={styles.dragInfoBox}>
                <IoIosReorder />
                <div className={styles.infoContent}>
                    <h4>Drag & Drop to Reorder</h4>
                    <p>Click and drag any rank item to reorder the hierarchy. The order will be automatically saved.</p>
                </div>
            </div>

            {error && (
                <div className={styles.error}>
                    <IoIosWarning />
                    {error}
                </div>
            )}

            <div className={styles.filterContainer}>
                <div className={styles.col}>
                    <h3><FaFilter /> Filter Ranks</h3>
                    <div className={styles.row}>
                        <Input
                            type="text"
                            id="search"
                            value={searchInput}
                            onChange={handleSearchChange}
                            placeholder="Search by name or description..."
                            icon={<IoIosSearch />}
                        />
                        <div className={styles.orderFilter}>
                            <Select
                                id="orderFilter"
                                value={orderFilter}
                                onChange={(e) => handleOrderFilterChange(e.target.value)}
                                options={[
                                    { value: "desc", label: "Highest Rank First" },
                                    { value: "asc", label: "Lowest Rank First" }
                                ]}
                                placeholder="Select order"
                                size="sm"
                                icon={<IoIosReorder />}
                            />
                        </div>
                        <Button onClick={handleResetFilters} variant="primary" hoverEffect="shine">
                            <IoIosOptions /> Reset
                        </Button>
                    </div>
                </div>
            </div>

            <div className={styles.contentContainer}>
                <h3><IoIosTrophy /> Rank List</h3>
                {loading ? (
                    <div className={styles.loadingContainer}>
                        <Spinner size="large" />
                        <p>Loading ranks...</p>
                    </div>
                ) : ranks.length === 0 ? (
                    <div className={styles.noResults}>
                        <IoIosWarning />
                        <p>No ranks found matching your filters.</p>
                    </div>
                ) : (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={ranks.map(rank => rank.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className={styles.tableContainer}>
                                <div className={styles.rankListContainer}>
                                    {rankListItems}
                                </div>
                            </div>
                        </SortableContext>
                    </DndContext>
                )}
            </div>

            <ConfirmationModal
                isOpen={showModal}
                title="Delete Rank"
                message={`Are you sure you want to delete the rank "${rankToDelete?.title}"?`}
                icon={<IoIosWarning />}
                iconColor="warning"
                confirmText="Delete Rank"
                cancelText="Cancel"
                confirmVariant="error"
                confirmIcon={<IoIosWarning />}
                onConfirm={deleteRank}
                onCancel={closeModal}
                isLoading={loading}
            />
        </div>
    );
};

const MemoizedRankList = memo(RankList);
export default MemoizedRankList;