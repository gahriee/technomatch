import React from "react";
import { IoMdLock, IoIosEye, IoIosEyeOff } from "react-icons/io";
import Button from "../../../../components/common/Button";
import Input from "../../../../components/common/Input";
import Spinner from "../../../../components/common/Spinner";
import styles from "./CompetitionModals.module.scss";

const JoinPrivateModal = ({
  joinModal,
  setJoinModal,
  handleJoinWithPassword,
  joinLoading
}) => {
  if (!joinModal.show) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setJoinModal({ show: false, competition: null, password: "", showPassword: false })}>
      <div className={styles.joinModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.joinModalHeader}>
          <h3>Join Private Competition</h3>
          <Button variant="outline" onClick={() => setJoinModal({ show: false, competition: null, password: "", showPassword: false })}>Close</Button>
        </div>
        <div className={styles.joinModalBody}>
          <p>Enter the password to join <strong>{joinModal.competition?.title}</strong></p>
          <div className={styles.passwordInput}>
            <Input
              type={joinModal.showPassword ? "text" : "password"}
              placeholder="Enter competition password"
              value={joinModal.password}
              onChange={(e) => setJoinModal(prev => ({ ...prev, password: e.target.value }))}
            />
            <Button
              variant="outline"
              onClick={() => setJoinModal(prev => ({ ...prev, showPassword: !prev.showPassword }))}
            >
              {joinModal.showPassword ? <IoIosEyeOff /> : <IoIosEye />}
            </Button>
          </div>
          <div className={styles.joinModalActions}>
            <Button
              variant="primary"
              onClick={handleJoinWithPassword}
              disabled={!joinModal.password.trim() || joinLoading}
              hoverEffect="shine"
            >
              {joinLoading ? <Spinner size="small" /> : <IoMdLock />}
              Apply
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JoinPrivateModal;