import React from "react";
import { IoIosEyeOff } from "react-icons/io";
import CompetitionCard from "../../../components/common/CompetitionCard";
import styles from "./MyCompetitionsSection.module.scss"; 

const MyCompetitionsSection = ({ items, onItemClick, appliedCompetitions, getCompetitionStatus }) => {
  if (items.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyStateIcon}>
          <IoIosEyeOff />
        </div>
        <p>You haven't joined any competitions yet. Browse available competitions to get started!</p>
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      {items.map(item => (
        <div key={item.id} className={styles.competitionCard}>
          <CompetitionCard
            title={item.title}
            description={item.description}
            poster={item.poster_url || item.poster}
            status={getCompetitionStatus(item)}
            date={item.date}
            time={item.time}
            duration={item.duration}
            onClick={() => onItemClick(item)}
            isApplied={appliedCompetitions.has(item.id)}
          />
        </div>
      ))}
    </div>
  );
};

export default MyCompetitionsSection;