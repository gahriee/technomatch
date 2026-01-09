import React from 'react';
import StatsCard from './StatsCard';
import { FaTrophy as FaTrophySolid, FaMedal, FaAward } from 'react-icons/fa';
import styles from './BattleRoyaleStatsRow.module.scss';

const BattleRoyaleStatsRow = ({ first = 0, second = 0, third = 0, total = 0, classNames = {} }) => {
  return (
    <div className={styles.row}>
      <div className={styles.col}>
        <StatsCard
          title="1st Place"
          value={<span style={{ color: '#FFD700', display: 'inline-flex', alignItems: 'center', gap: 8 }}><FaTrophySolid /> {first}</span>}
          className={styles.top1}
        />
      </div>
      <div className={styles.col}>
        <StatsCard
          title="2nd Place"
          value={<span style={{ color: '#C0C0C0', display: 'inline-flex', alignItems: 'center', gap: 8 }}><FaMedal /> {second}</span>}
          className={styles.top2}
        />
      </div>
      <div className={styles.col}>
        <StatsCard
          title="3rd Place"
          value={<span style={{ color: '#CD7F32', display: 'inline-flex', alignItems: 'center', gap: 8 }}><FaAward /> {third}</span>}
          className={styles.top3}
        />
      </div>
      <div className={styles.col}>
        <StatsCard title="Total Matches" value={total} />
      </div>
    </div>
  );
};

export default BattleRoyaleStatsRow;

