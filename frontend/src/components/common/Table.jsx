import { memo, useCallback, useState, Fragment } from "react";
import { IoIosArrowUp, IoIosArrowDown, IoIosArrowForward } from "react-icons/io";
import Spinner from "./Spinner";
import PropTypes from "prop-types";
import styles from "./Table.module.scss";

const TableRow = memo(({ row, columns, renderRowDetails }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const handleRowClick = () => {
        if (renderRowDetails) {
            setIsExpanded(!isExpanded);
        }
    };

    return (
        <Fragment>
            <tr 
                onClick={handleRowClick} 
                className={`${renderRowDetails ? styles.clickableRow : ''} ${isExpanded ? styles.expanded : ''}`}
            >
                {columns.map((column, index) => (
                    <td key={column.accessor}>
                        {index === 0 && renderRowDetails && (
                            <IoIosArrowForward 
                                className={`${styles.expandIcon} ${isExpanded ? styles.open : ''}`} 
                            />
                        )}
                        {column.Cell
                            ? column.Cell({
                                  value: row[column.accessor],
                                  row: { ...row, original: row },
                              })
                            : row[column.accessor]}
                    </td>
                ))}
            </tr>
            {isExpanded && renderRowDetails && (
                <tr className={styles.expandedRow}>
                    <td colSpan={columns.length}>
                        {renderRowDetails(row)}
                    </td>
                </tr>
            )}
        </Fragment>
    );
});

TableRow.displayName = "TableRow";

const Table = ({
    columns,
    data,
    loading = false,
    noDataMessage = "No data found.",
    sortBy,
    onSort,
    className,
    variant = "default",
    style = {},
    tableProps = {},
    renderRowDetails, 
}) => {
    const handleSort = useCallback((accessor) => {
        if (!onSort) return;
        const isCurrent = sortBy?.field === accessor;
        const newDirection =
            isCurrent && sortBy?.direction === "asc" ? "desc" : "asc";
        onSort({ field: accessor, direction: newDirection });
    }, [onSort, sortBy]);

    const safeData = Array.isArray(data) ? data : [];

    return (
        <table className={`${styles.table} ${className || ""} ${styles[variant] || ""}`} style={style} {...tableProps}>
            <thead>
                <tr>
                    {columns.map((column) => (
                        <th
                            key={column.accessor}
                            style={{ width: column.width || "auto" }}
                            className={column.sortable ? styles.sortable : ""}
                            onClick={() =>
                                column.sortable && handleSort(column.accessor)
                            }
                        >
                            <span>
                                {column.Header}
                                {column.sortable && (
                                    <span className={styles.sortIndicator}>
                                        <IoIosArrowUp
                                            className={
                                                sortBy?.field ===
                                                    column.accessor &&
                                                sortBy?.direction === "asc"
                                                    ? styles.active
                                                    : ""
                                            }
                                        />
                                        <IoIosArrowDown
                                            className={
                                                sortBy?.field ===
                                                    column.accessor &&
                                                sortBy?.direction === "desc"
                                                    ? styles.active
                                                    : ""
                                            }
                                        />
                                    </span>
                                )}
                            </span>
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {loading ? (
                    <tr>
                        <td
                            colSpan={columns.length}
                            style={{ textAlign: "center" }}
                        >
                            <Spinner size="medium" label="Loading data..." />
                        </td>
                    </tr>
                ) : safeData.length > 0 ? (
                    safeData.map((row, index) => (
                        <TableRow
                            key={row.id || row.user_id || `row-${index}`}
                            row={row}
                            columns={columns}
                            renderRowDetails={renderRowDetails}
                        />
                    ))
                ) : (
                    <tr>
                        <td
                            colSpan={columns.length}
                            style={{ textAlign: "center" }}
                        >
                            {noDataMessage}
                        </td>
                    </tr>
                )}
            </tbody>
        </table>
    );
};

Table.propTypes = {
    columns: PropTypes.array.isRequired,
    data: PropTypes.array,
    loading: PropTypes.bool,
    noDataMessage: PropTypes.string,
    sortBy: PropTypes.shape({ field: PropTypes.string, direction: PropTypes.oneOf(["asc","desc"]) }),
    onSort: PropTypes.func,
    className: PropTypes.string,
    variant: PropTypes.string,
    style: PropTypes.object,
    tableProps: PropTypes.object,
    renderRowDetails: PropTypes.func,
};

export default memo(Table);