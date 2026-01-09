import React from "react";
import { IoMdLock, IoIosEye, IoIosEyeOff } from "react-icons/io";
import Button from "../../../../components/common/Button";
import Input from "../../../../components/common/Input";
import Spinner from "../../../../components/common/Spinner";
import styles from "./CompetitionModals.module.scss";

const GeneralJoinPrivateModal = ({
  privateJoinModal,
  setPrivateJoinModal,
  handleJoinPrivateWithPassword,
  joinLoading
}) => {
  if (!privateJoinModal.show) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setPrivateJoinModal({ show: false, password: "", showPassword: false, error: "" })}>
      <div className={styles.joinModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.joinModalHeader}>
          <h3>Join Private Competition</h3>
          <Button variant="outline" onClick={() => setPrivateJoinModal({ show: false, password: "", showPassword: false, error: "" })}>Close</Button>
        </div>
        <div className={styles.joinModalBody}>
          <p>Enter the 6-character password to join a private competition</p>
          {privateJoinModal.error && (
            <div className={styles.errorMessage}>
              {privateJoinModal.error}
            </div>
          )}
          <div className={styles.passwordInput}>
            <div className={styles.inputRow}>
              <Input
                type={privateJoinModal.showPassword ? "text" : "password"}
                placeholder="Enter 6-character password"
                value={privateJoinModal.password}
                onChange={(e) => setPrivateJoinModal(prev => ({ ...prev, password: e.target.value, error: "" }))}
                maxLength={6}
                hasError={!!privateJoinModal.error}
              />
              <Button
                variant="outline"
                onClick={() => setPrivateJoinModal(prev => ({ ...prev, showPassword: !prev.showPassword }))}
              >
                {privateJoinModal.showPassword ? <IoIosEyeOff /> : <IoIosEye />}
              </Button>
            </div>
          </div>
          <div className={styles.joinModalActions}>
            <Button
              variant="primary"
              onClick={handleJoinPrivateWithPassword}
              disabled={!privateJoinModal.password.trim() || joinLoading}
              hoverEffect="shine"
            >
              {joinLoading ? <Spinner size="small" /> : <IoMdLock />}
              {joinLoading ? "Applying..." : "Apply"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneralJoinPrivateModal;