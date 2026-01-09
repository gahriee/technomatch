import React from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import styles from './Pagination.module.scss';

const Pagination = ({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  hasMorePages = false,
  showInfo = true,
  className = ''
}) => {
  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (hasMorePages || currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <div className={`${styles.pagination} ${className}`}>
      <button 
        className={styles.paginationButton}
        onClick={handlePrevious}
        disabled={currentPage === 1}
        aria-label="Previous page"
      >
        <FaChevronLeft />
      </button>
      
      {showInfo && (
        <span className={styles.paginationInfo}>
          Page {currentPage} of {Math.max(totalPages, 1)}
        </span>
      )}
      
      <button 
        className={styles.paginationButton}
        onClick={handleNext}
        disabled={!hasMorePages && currentPage >= totalPages}
        aria-label="Next page"
      >
        <FaChevronRight />
      </button>
    </div>
  );
};

export default Pagination;
