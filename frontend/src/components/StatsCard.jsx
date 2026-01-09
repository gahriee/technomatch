import React from 'react';
import PropTypes from 'prop-types';
import styles from './StatsCard.module.scss';

const StatsCard = ({ title, value, subtext, icon, trend, className, style }) => {
  return (
    <div className={`${styles.statsCard} ${className || ''}`} style={style}>
      <div className={styles.cardHeader}>
        <h3 className={styles.cardTitle}>{title}</h3>
        {icon && <div className={styles.cardIcon}>{icon}</div>}
      </div>
      <div className={styles.cardBody}>
        <div className={styles.statValue}>
          {value}
          {trend && (
            <span className={`${styles.statTrend} ${
              trend.type === 'up' ? styles.trendUp : 
              trend.type === 'down' ? styles.trendDown : 
              styles.trendNone
            }`}>
              {trend.icon}
              {trend.value}
            </span>
          )}
        </div>
        {subtext && <p className={styles.cardSubtext}>{subtext}</p>}
      </div>
    </div>
  );
};

StatsCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.node.isRequired,
  subtext: PropTypes.node,
  icon: PropTypes.node,
  trend: PropTypes.shape({
    value: PropTypes.node,
    type: PropTypes.oneOf(['up', 'down', 'none']),
    icon: PropTypes.node
  }),
  className: PropTypes.string,
  style: PropTypes.object,
};

export default StatsCard; 