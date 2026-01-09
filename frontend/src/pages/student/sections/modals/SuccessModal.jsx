import React from "react";
import Button from "../../../../components/common/Button";
import styles from "./CompetitionModals.module.scss";

const SuccessModal = ({
  successModal,
  setSuccessModal,
  onAction
}) => {
  if (!successModal.show) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setSuccessModal({ show: false, message: "" })}>
      <div className={styles.joinModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.joinModalHeader}>
          <h3>Application Submitted</h3>
          <Button variant="outline" onClick={() => setSuccessModal({ show: false, message: "" })}>Close</Button>
        </div>
        <div className={styles.joinModalBody}>
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div style={{ fontSize: '3rem', color: 'var(--success-color, #10b981)', marginBottom: '1rem' }}>✓</div>
            <p style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>{successModal.message}</p>
            <p style={{ fontSize: '0.9rem', color: 'var(--secondary-text)' }}>
              You can check your application status in the "My Competitions" tab.
            </p>
          </div>
          <div className={styles.joinModalActions}>
            <Button
              variant="primary"
              onClick={onAction}
              hoverEffect="shine"
            >
              View My Competitions
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuccessModal;