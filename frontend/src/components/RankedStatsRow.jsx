import React from 'react';
import StatsCard from './StatsCard';
import styles from './RankedStatsRow.module.scss';

const RankedStatsRow = ({ wins = 0, losses = 0, draws = 0, total = 0, winClassName = '', lossClassName = '', drawClassName = ''}) => {
  return (
    <div className={styles.row}>
      <div className={styles.col}>
        <StatsCard
          title="Wins"
          value={<span style={{ color: 'var(--success-color)' }}>{wins}</span>}
          className={winClassName}
        />
      </div>
      <div className={styles.col}>
        <StatsCard
          title="Losses"
          value={<span style={{ color: 'var(--error-color)' }}>{losses}</span>}
          className={lossClassName}
        />
      </div>
      <div className={styles.col}>
        <StatsCard
          title="Draws"
          value={<span style={{ color: 'var(--warning-color)' }}>{draws}</span>}
          className={styles.drawClassName}
        />
      </div>
      <div className={styles.col}>
        <StatsCard title="Total Matches" value={total} />
      </div>
    </div>
  );
};

export default RankedStatsRow;

