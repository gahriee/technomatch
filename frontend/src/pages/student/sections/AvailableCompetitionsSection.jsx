import React from "react";
import { IoIosEye } from "react-icons/io";
import CompetitionCard from "../../../components/common/CompetitionCard";
import Button from "../../../components/common/Button";
import styles from "./AvailableCompetitionsSection.module.scss";

const AvailableCompetitionsSection = ({ items, onItemClick, appliedCompetitions, getCompetitionStatus }) => {
  if (items.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyStateIcon}>
          <IoIosEye />
        </div>
        <p>No competitions found. Check back later for new competitions!</p>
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
          <div className={styles.cardActions}>
            <Button
              variant="primary"
              onClick={() => onItemClick(item)}
              hoverEffect="shine"
            >
              <IoIosEye />
              View Details
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AvailableCompetitionsSection;