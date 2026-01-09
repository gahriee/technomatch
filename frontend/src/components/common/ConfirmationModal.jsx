import React from "react";
import PropTypes from "prop-types";
import { FaTimes } from "react-icons/fa";
import Button from "./Button";
import Spinner from "./Spinner";
import styles from "./ConfirmationModal.module.scss";

/**
 * ConfirmationModal - A reusable modal component for various confirmation dialogs
 * 
 * @param {Object} props - Component props
 * @param {boolean} props.isOpen - Whether the modal is visible
 * @param {string} props.title - Modal title
 * @param {string} props.message - Message to display in the modal
 * @param {React.ReactNode} props.icon - Icon to display in the modal
 * @param {string} props.iconColor - Color override for the icon (warning, error, info, success)
 * @param {React.ReactNode} props.children - Modal content (typically paragraphs of text)
 * @param {string} props.confirmText - Text for confirm button
 * @param {string} props.cancelText - Text for cancel button
 * @param {React.ReactNode} props.confirmIcon - Icon for confirm button
 * @param {string} props.confirmVariant - Button variant for confirm button (default is "secondary")
 * @param {Function} props.onConfirm - Function to call when user confirms
 * @param {Function} props.onCancel - Function to call when user cancels or closes modal
 * @param {boolean} props.showCloseButton - Whether to show the close button (X) in header
 * @param {string} props.warningText - Text to display as a warning (will be styled differently)
 * @param {boolean} props.isLoading - Whether the confirm action is loading
 * @param {boolean} props.cancelLoading - Whether the cancel action is loading
 * @param {Object} props.style - Custom inline styles for the component
 * @returns {React.ReactElement}
 */
const ConfirmationModal = ({
  isOpen,
  title,
  message,
  icon,
  iconColor = "warning",
  children,
  confirmText,
  cancelText,
  confirmIcon,
  confirmVariant = "primary",
  onConfirm,
  onCancel,
  showCloseButton = true,
  warningText,
  isLoading = false,
  cancelLoading = false,
  style = {},
  ...props
}) => {
  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} style={style} {...props}>
      <div className={styles.modalContent}>
        <div className={styles.modalHeader}>
          <h3>{title}</h3>
          {showCloseButton && !isLoading && !cancelLoading && (
            <button
              className={styles.closeButton}
              onClick={onCancel}
              aria-label="Close modal"
              type="button"
            >
              <FaTimes />
            </button>
          )}
        </div>
        <div className={styles.modalBody}>
          {icon && (
            <div 
              className={`${styles.warningIcon} ${styles[iconColor] || ""}`}
            >
              {icon}
            </div>
          )}
          {message && <p className={styles.message}>{message}</p>}
          {children}
          {warningText && <p className={styles.warningText}>{warningText}</p>}
        </div>
        <div className={styles.modalActions}>
          <Button
            onClick={onConfirm}
            variant={confirmVariant || "outline-warning"}
            hoverEffect="shine"
            disabled={isLoading || cancelLoading}
            size="md"
          >
            {isLoading ? (
              <>
                <span className={styles.spinner}></span>
                Loading...
              </>
            ) : (
              <>
                {confirmIcon && <span className={styles.btnIcon}>{confirmIcon}</span>}
                <span>{confirmText}</span>
              </>
            )}
          </Button>
          <Button
            onClick={onCancel}
            variant="outline"
            disabled={isLoading || cancelLoading}
            size="md"
          >
            {cancelLoading ? (
              <>
                <span className={styles.spinner}></span>
                Loading...
              </>
            ) : (
              <span>{cancelText}</span>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

ConfirmationModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  message: PropTypes.string,
  icon: PropTypes.node,
  iconColor: PropTypes.oneOf(['warning', 'error', 'info', 'success']),
  children: PropTypes.node,
  confirmText: PropTypes.string.isRequired,
  cancelText: PropTypes.string.isRequired,
  confirmIcon: PropTypes.node,
  confirmVariant: PropTypes.string,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  showCloseButton: PropTypes.bool,
  warningText: PropTypes.string,
  isLoading: PropTypes.bool,
  cancelLoading: PropTypes.bool,
  style: PropTypes.object,
};

export default ConfirmationModal; 