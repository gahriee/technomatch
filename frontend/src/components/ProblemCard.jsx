import React from "react";
import { Link } from "react-router-dom";
import styles from "./ProblemCard.module.scss";

const ProblemCard = ({ 
  id, 
  title, 
  difficulty, 
  progress_status, 
  tags,
  submission_count,
  success_rate
}) => {
  const statusClass = progress_status ? progress_status.toLowerCase() : 'not_attempted';
  
  return (
    <div className={`${styles.problemCard} ${styles[`status_${statusClass}`]}`}>
      <div className={styles.problemHeader}>
        <div className={styles.problemIdentifier}>
          <span className={styles.problemTitle}>{title}</span>
          <span className={`${styles.difficultyBadge} ${styles[difficulty?.toLowerCase()]}`}>
            {difficulty}
          </span>
        </div>
        {progress_status && (
          <span className={`${styles.statusBadge} ${styles[statusClass]}`}>
            {progress_status}
          </span>
        )}
      </div>
      
      <div className={styles.problemDetails}>
        
        {tags && tags.length > 0 && (
          <div className={styles.tagContainer}>
            {tags.slice(0, 3).map((tag, index) => (
              <span key={index} className={styles.tag}>
                {tag}
              </span>
            ))}
            {tags.length > 3 && (
              <span className={styles.moreTag}>+{tags.length - 3}</span>
            )}
          </div>
        )}
      </div>
      
      <div className={styles.problemFooter}>
        <div className={styles.statsContainer}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Submissions</span>
            <span className={styles.statValue}>{submission_count || 0}</span>
          </div>
          
          <div className={styles.stat}>
            <span className={styles.statLabel}>Success Rate</span>
            <div className={styles.successRate}>
              <div className={styles.successRateBar}>
                <div
                  className={styles.successRateFill}
                  style={{ width: `${success_rate || 0}%` }}
                ></div>
              </div>
              <span>{success_rate ? `${success_rate.toFixed(1)}%` : "0%"}</span>
            </div>
          </div>
        </div>
        
        <Link to={`/progressive/game/${id}`} className={styles.solveButton}>
          Solve
        </Link>
      </div>
    </div>
  );
};

export default ProblemCard;
