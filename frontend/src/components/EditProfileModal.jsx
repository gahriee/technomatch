import React, { useState, useEffect } from 'react';
// We reuse the same styles as the onboarding modal, as requested
import styles from './StudentOnboardingModal.module.scss';
import Input from './common/Input';
import Button from './common/Button';
import Select from './common/Select';
import { apiRequest } from '../utils/apiRequests';
import { inputRestriction, formErrorHandling } from '../utils/formUtils';
import { useAuth } from '../contexts/AuthContext';
import { FaUser, FaUniversity, FaQuoteLeft, FaEdit, FaCheck } from 'react-icons/fa';

// --- Reusing assets from StudentOnboardingModal ---
const AVATAR_SEEDS = [
  'Explorer', 'Coder', 'Ninja', 'Wizard', 'Pilot', 'Artist', 'Architect', 'Rocket', 'Phoenix', 'Nebula'
];

const avatarUrlFor = (seed) =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,ffdfbf,ffd5dc`;

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' }
];

const CAMPUS_OPTIONS = [
  { value: 'valenzuela', label: 'Valenzuela Campus' },
  { value: 'quezon', label: 'Quezon Campus' },
  { value: 'antipolo', label: 'Antipolo Campus' },
  { value: 'pampanga', label: 'Pampanga Campus' },
  { value: 'nueva_ecija', label: 'Nueva Ecija Campus' },
  { value: 'laguna', label: 'Laguna Campus' }
];
// --- End of reused assets ---

/**
 * EditProfileModal
 * A modal for editing an existing user's profile.
 *
 * Props:
 * - isOpen (boolean): Controls if the modal is visible.
 * - onClose (function): Function to call when the modal should be closed.
 * - onProfileUpdate (function): Function to call after a successful profile update.
 * - currentUser (object): The user's current profile data to pre-populate the form.
 */
const EditProfileModal = ({ isOpen, onClose, onProfileUpdate, currentUser }) => {
  const { token } = useAuth();
  
  // Form data state
  const [username, setUsername] = useState('');
  const [gender, setGender] = useState('');
  const [bio, setBio] = useState('');
  const [campus, setCampus] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('');
  
  // Store the original username to check if it has changed
  const [originalUsername, setOriginalUsername] = useState('');
  
  // Error states
  const [usernameError, setUsernameError] = useState('');
  const [genderError, setGenderError] = useState('');
  const [bioError, setBioError] = useState('');
  const [campusError, setCampusError] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [generalError, setGeneralError] = useState('');
  
  // UI states
  const [submitting, setSubmitting] = useState(false);
  const [modalFading, setModalFading] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [showSuccess, setShowSuccess] = useState(false);

  // Pre-populate form when modal opens or currentUser data changes
  useEffect(() => {
    if (currentUser && isOpen) {
      setUsername(currentUser.username || '');
      setOriginalUsername(currentUser.username || '');
      setGender(currentUser.gender || '');
      setBio(currentUser.bio || '');
      setCampus(currentUser.university || '');
      setSelectedAvatar(currentUser.avatar || avatarUrlFor(AVATAR_SEEDS[0]));
      
      // Clear errors
      setUsernameError('');
      setGenderError('');
      setBioError('');
      setCampusError('');
      setAvatarError('');
      setGeneralError('');
      setShowSuccess(false);
    }
  }, [currentUser, isOpen]);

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

  const handleClose = () => {
    if (submitting) return; // Don't close while submitting
    setModalFading(true);
    setTimeout(() => {
      setModalFading(false);
      onClose?.();
    }, 300);
  };

  const validateForm = async () => {
    // Clear all previous errors
    setUsernameError('');
    setGenderError('');
    setBioError('');
    setCampusError('');
    setAvatarError('');
    setGeneralError('');
    
    let isValid = true;

    // 1. Username Validation
    if (!username.trim()) {
      setUsernameError('Username is required');
      isValid = false;
    } else if (username.length < 3) {
      setUsernameError('Username must be at least 3 characters long');
      isValid = false;
    } else if (!/^[A-Za-z0-9_]+$/.test(username)) {
      setUsernameError('Username may only contain letters, numbers, and underscores');
      isValid = false;
    }

    // 2. Check username availability *only if it changed*
    if (isValid && username.trim() !== originalUsername) {
      try {
        const headers = { headers: { Authorization: `Bearer ${token}` } };
        await apiRequest(`/api/student/user-profiles/check-username`, {
          username: username.trim()
        }, 'post', headers);
      } catch (err) {
        // --- START: CORRECTED ERROR HANDLING ---
        // This logic matches your working StudentOnboardingModal.jsx
        
        console.error("Raw username validation error:", err); // Keep this for debugging
        
        let errorMessage = 'The username is taken'; // default
      
        if (err?.type === 'validation' && err.errors?.username) {
          errorMessage = Array.isArray(err.errors.username) ? err.errors.username[0] : err.errors.username;
        } else if (err?.data?.errors?.username) { // Fallback check
          errorMessage = Array.isArray(err.data.errors.username) ? err.data.errors.username[0] : err.data.errors.username;
        } else if (err?.message) {
          errorMessage = err.message;
        }
        
        setUsernameError(errorMessage);
        isValid = false;
        // --- END: CORRECTED ERROR HANDLING ---
      }
    }
    
    // 3. Gender Validation
    if (!gender) {
      setGenderError('Gender selection is required');
      isValid = false;
    }

    // 4. Campus Validation
    if (!campus) {
      setCampusError('Campus selection is required');
      isValid = false;
    }
    
    // 5. Bio Validation (optional field, but has length limit)
    if (bio && bio.length > 500) {
      setBioError('Bio must be 500 characters or less');
      isValid = false;
    }
    
    // 6. Avatar Validation
    if (!selectedAvatar) {
      setAvatarError('Avatar selection is required');
      isValid = false;
    }

    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const isValid = await validateForm();
    if (!isValid) {
      setSubmitting(false);
      return;
    }

    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      
      // Use the 'completeProfile' endpoint which now also handles avatar
      await apiRequest(`/api/student/user-profiles/complete-profile`, {
        username: username.trim(),
        gender,
        bio: bio.trim(),
        university: campus,
        avatar: selectedAvatar
      }, 'post', headers);
      
      // Show success state
      setSubmitting(false);
      setShowSuccess(true);
      
      // Trigger dashboard refresh and close modal after a delay
      setTimeout(() => {
        onProfileUpdate?.(); // Refresh dashboard data
        handleClose();
      }, 1500); // Wait 1.5 seconds

    } catch (err) {
      console.error('Profile update error:', err);
      // This block handles server-side validation on final submit
      if (err?.type === 'validation' && err.errors) {
        // Handle validation errors from the server
        const formatted = formErrorHandling.formatValidationErrors(err.errors, {
          general: '', 
          username: '', 
          gender: '', 
          bio: '', 
          university: '', // 'university' is the key from backend
          avatar: '' 
        });
        setUsernameError(formatted.username || '');
        setGenderError(formatted.gender || '');
        setBioError(formatted.bio || '');
        setCampusError(formatted.university || ''); // Match key 'university'
        setAvatarError(formatted.avatar || '');
        setGeneralError(formatted.general || 'An error occurred. Please check your inputs.');
      } else {
        setGeneralError(err?.message || 'Failed to update profile. Please try again.');
      }
      setSubmitting(false);
      setShowSuccess(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`${styles.modalOverlay} ${modalFading ? styles.fadeOut : ''}`}>
      <div className={styles.modalContainer}>
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>
              <FaEdit />
            </div>
            <div>
              <h3>Edit Your Profile</h3>
              <p className={styles.subtitle}>
                Update your public profile information.
              </p>
            </div>
          </div>
          {/* We remove the stepper as it's not needed for editing */}
        </div>

        {/* Show success message instead of form */}
        {showSuccess ? (
          <div className={`${styles.completeBody} ${styles.stepContent}`}>
            <div className={styles.successIcon}><FaCheck /></div>
            <h4 className={styles.headline}>Profile Updated!</h4>
            <p className={styles.sub}>
              Your changes have been saved successfully.
            </p>
            <div className={styles.summary}>
              <img src={selectedAvatar} alt="Avatar" className={styles.avatarMini} />
              <span>{username || 'Profile'}</span>
            </div>
          </div>
        ) : (
          // Show the main edit form
          <form onSubmit={handleSubmit} className={`${styles.formBody} ${styles.stepContent}`}>
            {generalError && <div className={styles.errorMsg}><strong>{generalError}</strong></div>}
            
            {/* Username */}
            <div className={styles.usernameRow}>
              
              {/* --- ADD THIS BLOCK --- */}
              {usernameError && (
                <div className={styles.errorMsg} style={{ marginBottom: '0.5rem', marginTop: 0 }}>
                  <strong>{usernameError}</strong>
                </div>
              )}
              {/* --- END OF BLOCK --- */}
              
              <Input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyPress={inputRestriction.alphaNumeric}
                placeholder="Username"
                required
                floatingLabel
                icon={<FaUser />}
                error={usernameError || undefined} // This line is correct
              />
              <p className={styles.helpText}>
                Your public display name. 3-30 characters, letters, numbers, and underscores only.
              </p>
            </div>

            {/* Gender */}
            <div className={styles.genderRow}>
              {/* You can add error blocks for other fields here too */}
              {genderError && (
                <div className={styles.errorMsg} style={{ marginBottom: '0.5rem', marginTop: 0 }}>
                  <strong>{genderError}</strong>
                </div>
              )}
              <Select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                options={GENDER_OPTIONS}
                placeholder="Select your gender"
                required
                floatingLabel
                error={genderError || undefined}
              />
            </div>

            {/* Bio & Campus */}
            <div className={styles.bioRow}>
              <Input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Your bio (optional)"
                floatingLabel
                icon={<FaQuoteLeft />}
                error={bioError || undefined}
                style={{ marginBottom: '1rem' }}
              />
              <Select
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                options={CAMPUS_OPTIONS}
                placeholder="Select your campus"
                required
                floatingLabel
                icon={<FaUniversity />}
                error={campusError || undefined}
                style={{ marginBottom: '1rem' }}
              />
              {bio && (
                <p className={styles.helpText}>
                  <span style={{ color: bio.length > 500 ? 'var(--error-color)' : 'var(--secondary-text)' }}>
                    Bio: ({bio.length}/500 characters)
                  </span>
                </p>
              )}
            </div>

            {/* Avatar Grid */}
            <h4 className={styles.headline} style={{ textAlign: 'left', fontSize: '1rem', marginTop: '0.5rem', marginBottom: '0.5rem' }}>
              Choose Your Avatar
            </h4>
            {avatarError && <p className={styles.errorMsg} style={{ marginTop: 0 }}>{avatarError}</p>}
            <div className={styles.avatarGrid}>
              {AVATAR_SEEDS.map((seed) => {
                const url = avatarUrlFor(seed);
                const selected = selectedAvatar === url;
                return (
                  <button
                    key={seed}
                    type="button"
                    onClick={() => setSelectedAvatar(url)}
                    className={`${styles.avatarBtn} ${selected ? styles.selected : ''}`}
                  >
                    <img src={url} alt={seed} className={styles.avatarImage} />
                    <div className={styles.avatarLabel}>{seed}</div>
                  </button>
                );
              })}
            </div>

            {/* Form Actions */}
            <div className={styles.modalActions} style={{ marginTop: '1.5rem' }}>
              <Button 
                type="button"
                variant="outline" 
                onClick={handleClose}
                disabled={submitting}
                size={isMobile ? 'md' : 'lg'}
                style={{ 
                  padding: isMobile ? '0.8rem 1.5rem' : '0.9rem 1.8rem', 
                  borderRadius: '10px' 
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                size={isMobile ? 'md' : 'lg'}
                style={{
                  padding: isMobile ? '0.8rem 1.5rem' : '0.9rem 1.8rem',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: isMobile ? '0.9rem' : '1rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  boxShadow: '0 8px 15px rgba(229, 62, 62, 0.25)'
                }}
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

export default EditProfileModal;