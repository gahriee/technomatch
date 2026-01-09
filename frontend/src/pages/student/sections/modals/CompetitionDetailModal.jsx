import React from "react";
import { Link } from "react-router-dom";
import { IoMdCheckmark, IoMdLock, IoMdAdd } from "react-icons/io";
import Button from "../../../../components/common/Button";
import Spinner from "../../../../components/common/Spinner";
import { timeFormatting } from "../../../../utils/formUtils";
import styles from "./CompetitionModals.module.scss";

const CompetitionDetailModal = ({
  modalItem,
  setModalItem,
  activeTab,
  appliedCompetitions,
  getCompetitionStatus,
  handleJoinCompetition,
  joinLoading
}) => {
  if (!modalItem) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setModalItem(null)}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalPoster}>
          {modalItem.poster ? (
            <img src={modalItem.poster_url || modalItem.poster} alt={modalItem.title} />
          ) : (
            <div className={styles.modalPosterFallback}>{modalItem.title?.[0] || 'C'}</div>
          )}
        </div>
        <div className={styles.modalBody}>
          <div className={styles.modalHeader}>
            <h3 className={styles.modalTitle}>{modalItem.title}</h3>
            <Button variant="outline" onClick={() => setModalItem(null)}>Close</Button>
          </div>
          <div className={styles.modalMeta}>
            <span>Date: {modalItem.date ? new Date(modalItem.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'TBD'}</span>
            <span>Time: {modalItem.time ? timeFormatting.to12Hour(modalItem.time) : 'TBD'}</span>
            <span>Duration: {modalItem.duration ? `${modalItem.duration} minutes` : 'TBD'}</span>
            <span>Type: {modalItem.is_private ? 'Private' : 'Public'}</span>
          </div>
          <p className={styles.modalDescription}>{modalItem.description || 'No description provided.'}</p>
          <div className={styles.modalActions}>
            {activeTab === "competitions" && (
              <Button
                variant={appliedCompetitions.has(modalItem.id) ? "success" : "primary"}
                hoverEffect="shine"
                onClick={() => handleJoinCompetition(modalItem)}
                disabled={getCompetitionStatus(modalItem) !== "open" || joinLoading || appliedCompetitions.has(modalItem.id)}
              >
                {joinLoading ? <Spinner size="small" /> :
                  appliedCompetitions.has(modalItem.id) ? <IoMdCheckmark /> :
                    (modalItem.is_private ? <IoMdLock /> : <IoMdAdd />)}
                {joinLoading ? "Applying..." :
                  appliedCompetitions.has(modalItem.id) ? "Applied" :
                    (modalItem.is_private ? "Apply to Private" : "Apply")}
              </Button>
            )}
            {activeTab === "my-competitions" && getCompetitionStatus(modalItem) === "active" && (
              <Button
                variant="primary"
                hoverEffect="shine"
                as={Link}
                to={`/student/competition/${modalItem.id}/solve`}
              >
                Start Solving
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompetitionDetailModal;