import React, { useState, useEffect } from 'react';
// We reuse the same styles as the onboarding/edit modal
import styles from './StudentOnboardingModal.module.scss'; 
import Input from './common/Input';
import Button from './common/Button';
import { apiRequest } from '../utils/apiRequests';
import { useAuth } from '../contexts/AuthContext';
// Removed FaEye and FaEyeSlash, as the Input component will handle them
import { FaLock, FaEdit, FaCheck } from 'react-icons/fa'; 
import { passwordValidation } from '../utils/formUtils'; // Import password utils

/**
 * ChangePasswordModal
 * A modal for changing the user's password.
 *
 * Props:
 * - isOpen (boolean): Controls if the modal is visible.
 * - onClose (function): Function to call when the modal should be closed.
 */
const ChangePasswordModal = ({ isOpen, onClose }) => {
  const { token } = useAuth();
  
  // Form data state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Error states
  const [currentPasswordError, setCurrentPasswordError] = useState('');
  const [newPasswordError, setNewPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [generalError, setGeneralError] = useState('');
  
  // UI states
  const [submitting, setSubmitting] = useState(false);
  const [modalFading, setModalFading] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [showSuccess, setShowSuccess] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0 });

  // Removed the manual toggle states (showCurrent, showNew, showConfirm)

  // Clear form when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setCurrentPasswordError('');
      setNewPasswordError('');
      setConfirmPasswordError('');
      setGeneralError('');
      setShowSuccess(false);
      setPasswordStrength({ score: 0 });
    }
  }, [isOpen]);

  // Handle body overflow
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Handle responsive behavior
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Update password strength meter
  useEffect(() => {
    if (newPassword) {
      setPasswordStrength(passwordValidation.checkStrength(newPassword));
    } else {
      setPasswordStrength({ score: 0 });
    }
  }, [newPassword]);


  const handleClose = () => {
    if (submitting) return; // Don't close while submitting
    setModalFading(true);
    setTimeout(() => {
      setModalFading(false);
      onClose?.();
    }, 300);
  };

  const validateForm = () => {
    // Clear all previous errors
    setCurrentPasswordError('');
    setNewPasswordError('');
    setConfirmPasswordError('');
    setGeneralError('');
    
    let isValid = true;

    if (!currentPassword) {
      setCurrentPasswordError('Current password is required');
      isValid = false;
    }
    
    if (!newPassword) {
      setNewPasswordError('New password is required');
      isValid = false;
    } else if (newPassword.length < 8) {
      setNewPasswordError('New password must be at least 8 characters long');
      isValid = false;
    }
    
    if (!confirmPassword) {
      setConfirmPasswordError('Please confirm your new password');
      isValid = false;
    } else if (newPassword && newPassword !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match');
      isValid = false;
    }

    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    if (!validateForm()) {
      setSubmitting(false);
      return;
    }

    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      
      await apiRequest(`/api/student/user-profiles/update-password`, {
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      }, 'post', headers);
      
      // Show success state
      setSubmitting(false);
      setShowSuccess(true);
      
      // Close modal after a delay
      setTimeout(() => {
        handleClose();
      }, 1500); // Wait 1.5 seconds

    } catch (err) {
      console.error('Password update error:', err);
      if (err?.type === 'validation' && err.errors) {
        // Handle validation errors from the server
        setCurrentPasswordError(err.errors.current_password || '');
        setNewPasswordError(err.errors.new_password || '');
        setConfirmPasswordError(err.errors.new_password_confirmation || '');
        setGeneralError(err.errors.general || '');
      } else {
        setGeneralError(err?.message || 'Failed to update password. Please try again.');
      }
      setSubmitting(false);
      setShowSuccess(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`${styles.modalOverlay} ${modalFading ? styles.fadeOut : ''}`}>
      <div className={styles.modalContainer} style={{ maxWidth: '500px' }}>
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>
              <FaLock />
            </div>
            <div>
              <h3>Change Password</h3>
              <p className={styles.subtitle}>
                Update your account's password.
              </p>
            </div>
          </div>
        </div>

        {/* Show success message instead of form */}
        {showSuccess ? (
          <div className={`${styles.completeBody} ${styles.stepContent}`}>
            <div className={styles.successIcon}><FaCheck /></div>
            <h4 className={styles.headline}>Password Updated!</h4>
            <p className={styles.sub}>
              Your password has been changed successfully.
            </p>
          </div>
        ) : (
          // Show the main edit form
          <form onSubmit={handleSubmit} className={`${styles.formBody} ${styles.stepContent}`}>
            {generalError && <div className={styles.errorMsg}><strong>{generalError}</strong></div>}
            
            {currentPasswordError && <div className={styles.errorMsg}><strong>{currentPasswordError}</strong></div>}
            <Input
              type="password" // Set to password
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current Password"
              required
              floatingLabel
              icon={<FaLock />}
              error={currentPasswordError || undefined}
              style={{ marginBottom: '1rem' }}
              isPassword={true} // <-- ADD THIS (like Login.jsx)
              // Removed manual rightIcon
            />

            {newPasswordError && <div className={styles.errorMsg}><strong>{newPasswordError}</strong></div>}
            <Input
              type="password" // Set to password
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password"
              required
              floatingLabel
              icon={<FaLock />}
              error={newPasswordError || undefined}
              isPassword={true} // <-- ADD THIS (like Login.jsx)
              // Removed manual rightIcon
            />
            
            {/* Password Strength Meter (Optional but recommended) */}
            {newPassword.length > 0 && (
              <div className={styles.passwordStrengthMeter}>
                <div 
                  className={`${styles.strengthBar} ${styles[`strength-${passwordStrength.score}`]}`}
                  style={{ width: `${(passwordStrength.score / 4) * 100}%` }}
                />
                <span className={styles.strengthLabel}>
                  Strength: {passwordValidation.getStrengthLabel(passwordStrength.score)}
                </span>
              </div>
            )}

            {confirmPasswordError && <div className={styles.errorMsg}><strong>{confirmPasswordError}</strong></div>}
            <Input
              type="password" // Set to password
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm New Password"
              required
              floatingLabel
              icon={<FaLock />}
              error={confirmPasswordError || undefined}
              style={{ marginTop: '1rem' }}
              isPassword={true} // <-- ADD THIS (like Login.jsx)
              // Removed manual rightIcon
            />

            {/* Form Actions */}
            <div className={styles.modalActions} style={{ marginTop: '1.5rem' }}>
              <Button 
                type="button"
                variant="outline" 
                onClick={handleClose}
                disabled={submitting}
                size={isMobile ? 'md' : 'lg'}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                size={isMobile ? 'md' : 'lg'}
                hoverEffect="shine"
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

// Add minimal CSS for the strength meter to your SASS file
// You can add this to the bottom of StudentOnboardingModal.module.scss

/*
.passwordStrengthMeter {
  margin-top: 8px;
  .strengthBar {
    height: 6px;
    border-radius: 3px;
    transition: width 0.3s ease, background-color 0.3s ease;
    background: var(--border);
  }
  .strength-1 { background: #e74c3c; } // Weak
  .strength-2 { background: #f39c12; } // Fair
  .strength-3 { background: #2ecc71; } // Good
  .strength-4 { background: #27ae60; } // Strong
  
  .strengthLabel {
    font-size: 11px;
    color: var(--secondary-text);
    margin-top: 4px;
    display: block;
  }
}

// This CSS is no longer needed if isPassword={true} adds its own button
.passwordToggle {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--secondary-text);
  padding: 0 4px;
  display: flex;
  align-items: center;
  &:hover {
    color: var(--text);
  }
}
*/

export default ChangePasswordModal;