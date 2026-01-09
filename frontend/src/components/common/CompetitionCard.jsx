import React from "react";
import PropTypes from "prop-types";
import styles from "./CompetitionCard.module.scss";
import { timeFormatting } from "../../utils/formUtils";

const CompetitionCard = ({ title, description, poster, onClick, status, date, time, duration, isApplied }) => {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div 
      className={styles.card} 
      onClick={onClick} 
      role="button" 
      tabIndex={0} 
      onKeyDown={handleKeyDown}
    >
      <div className={styles.posterWrapper}>
        {poster ? (
          <img src={poster} alt={title} className={styles.poster} loading="lazy" />
        ) : (
          <div className={styles.posterFallback}>{title?.[0] || 'C'}</div>
        )}
        {isApplied && <span className={`${styles.badge} ${styles.applied}`}>Applied</span>}
        {status && !isApplied && <span className={`${styles.badge} ${styles[status] || ''}`}>{status}</span>}
      </div>
      <div className={styles.content}>
        <h4 className={styles.title}>{title}</h4>
        <p className={styles.description} title={description}>{description || 'No description available.'}</p>
        {date && (
          <div className={styles.meta}>
            <span>{new Date(date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
            {time && <span className={styles.time}>{timeFormatting.to12Hour(time)}</span>}
            {duration && <span className={styles.duration}>{duration} min</span>}
          </div>
        )}
      </div>
    </div>
  );
};

CompetitionCard.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  poster: PropTypes.string,
  onClick: PropTypes.func,
  status: PropTypes.string,
  date: PropTypes.any,
  time: PropTypes.string,
  duration: PropTypes.number,
  isApplied: PropTypes.bool,
};

export default CompetitionCard;