import React from 'react';
import styles from './RankProgressCard.module.scss';
import { FaTrophy } from 'react-icons/fa';

const RankProgressCard = ({ rank = 'Unranked', points = 0, min = 0, max = 100, icon, color }) => {
  const pct = Math.max(0, Math.min(100, ((points - min) / (max - min)) * 100));
  
  // Convert hex color to RGB for CSS variables
  const hexToRgb = (hex) => {
    if (!hex) return null;
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
  };
  
  const customColorRgb = color ? hexToRgb(color) : null;
  
  return (
    <div className={styles.rankSection}>
      <div className={styles.header}><h2>Rank Progression</h2></div>
      <div className={styles.rankHeader}>
        <div 
          className={styles.rankIconCircle}
          style={color ? {
            '--custom-color': color,
            '--custom-color-rgb': customColorRgb,
            background: `radial-gradient(circle at 30% 30%, rgba(${customColorRgb}, .18), rgba(${customColorRgb}, .08))`,
            color: color,
            boxShadow: `0 12px 30px rgba(${customColorRgb}, .20), inset 0 0 0 4px rgba(${customColorRgb}, .25)`
          } : {}}
        >
          {icon || <FaTrophy />}
        </div>
        <div className={styles.rankText}>
          <div className={styles.rankTier}>{rank}</div>
          <div className={styles.rankRating}>Points: {points}</div>
        </div>
      </div>
      <div className={styles.progressBar}>
        <div 
          className={styles.progressFill} 
          style={{ 
            width: `${pct}%`,
            ...(color && { background: color })
          }} 
        />
      </div>
      <div className={styles.rankScale}><span>{min}</span><span>{max}</span></div>
    </div>
  );
};

export default RankProgressCard;

