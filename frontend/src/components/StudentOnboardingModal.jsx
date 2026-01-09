import React, { useState, useEffect } from 'react';
import styles from './StudentOnboardingModal.module.scss';
import Input from './common/Input';
import Button from './common/Button';
import Select from './common/Select';
import { apiRequest } from '../utils/apiRequests';
import { inputRestriction, formErrorHandling } from '../utils/formUtils';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { FaUserAlt, FaGamepad, FaMagic, FaTrophy, FaUser, FaUniversity, FaQuoteLeft } from 'react-icons/fa';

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

const StudentOnboardingModal = ({ isOpen, onClose }) => {
  const { token } = useAuth();
  const { refreshProfile } = useProfile();
  const [modalStep, setModalStep] = useState(1);
  
  // Form data state
  const [username, setUsername] = useState('');
  const [gender, setGender] = useState('');
  const [bio, setBio] = useState('');
  const [campus, setCampus] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(avatarUrlFor(AVATAR_SEEDS[0]));
  
  // Error states
  const [usernameError, setUsernameError] = useState('');
  const [genderError, setGenderError] = useState('');
  const [bioError, setBioError] = useState('');
  const [campusError, setCampusError] = useState('');
  const [avatarError, setAvatarError] = useState('');
  
  // UI states
  const [submitting, setSubmitting] = useState(false);
  const [modalFading, setModalFading] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  // Handle body overflow when modal is open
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

  if (!isOpen) return null;

  const handleUsernameNext = async (e) => {
    e.preventDefault();
    setUsernameError('');
    
    // Basic validation
    if (!username.trim()) {
      setUsernameError('Username is required');
      return;
    }
    
    if (username.length < 3) {
      setUsernameError('Username must be at least 3 characters long');
      return;
    }
    
    if (!/^[A-Za-z0-9_]+$/.test(username)) {
      setUsernameError('Username may only contain letters, numbers, and underscores');
      return;
    }
    
    // Check if username is already taken
    try {
      setSubmitting(true);
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      await apiRequest(`/api/student/user-profiles/check-username`, {
        username: username.trim()
      }, 'post', headers);
      setModalStep(2);
    } catch (err) {
      let errorMessage = 'The username is taken'; // default
      
      if (err?.type === 'validation' && err.errors?.username) {
        errorMessage = Array.isArray(err.errors.username) ? err.errors.username[0] : err.errors.username;
      } else if (err?.data?.errors?.username) {
        errorMessage = Array.isArray(err.data.errors.username) ? err.data.errors.username[0] : err.data.errors.username;
      } else if (err?.message) {
        errorMessage = err.message;
      }
      
      setUsernameError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenderNext = async (e) => {
    e.preventDefault();
    setGenderError('');
    
    if (!gender) {
      setGenderError('Gender selection is required');
      return;
    }
    
    if (!['male', 'female'].includes(gender)) {
      setGenderError('Please select a valid gender option');
      return;
    }
    
    setModalStep(3);
  };

  const handleBioNext = async (e) => {
    e.preventDefault();
    setBioError('');
    setCampusError('');
    
    // Bio validation (optional)
    if (bio && bio.length > 500) {
      setBioError('Bio must be 500 characters or less');
      return;
    }
    
    // Campus validation (required)
    if (!campus) {
      setCampusError('Campus selection is required');
      return;
    }
    
    const validCampuses = ['valenzuela', 'quezon', 'antipolo', 'pampanga', 'nueva_ecija', 'laguna'];
    if (!validCampuses.includes(campus)) {
      setCampusError('Please select a valid campus');
      return;
    }
    
    setModalStep(4);
  };

  const handleAvatarNext = async () => {
    setAvatarError('');
    
    if (!selectedAvatar) {
      setAvatarError('Avatar selection is required');
      return;
    }
    
    // Validate avatar URL format
    try {
      new URL(selectedAvatar);
    } catch (error) {
      setAvatarError('Please select a valid avatar');
      return;
    }
    try {
      setSubmitting(true);
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      
      // Save all profile data at once
      await apiRequest(`/api/student/user-profiles/complete-profile`, {
        username,
        gender,
        bio,
        university: campus,
        avatar: selectedAvatar
      }, 'post', headers);
      
      setModalStep(5);
      setSubmitting(false);
      setTimeout(() => {
        setModalFading(true);
        setTimeout(() => {
          setModalFading(false);
          refreshProfile(); // Refresh profile data after onboarding
          onClose?.();
        }, 300);
      }, 3000);
    } catch (err) {
      console.error('Profile completion error:', err);
      if (err?.type === 'validation' && err.errors) {
        console.error('Validation errors:', err.errors);
        const formatted = formErrorHandling.formatValidationErrors(err.errors, { 
          general: '', 
          username: '', 
          gender: '', 
          bio: '', 
          campus: '', 
          avatar: '' 
        });
        setAvatarError(formatted.avatar || formatted.general || 'Failed to save profile.');
      } else {
        setAvatarError(err?.message || 'Failed to save profile.');
      }
      setSubmitting(false);
    }
  };

  return (
    <div className={`${styles.modalOverlay} ${modalFading ? styles.fadeOut : ''}`}>
      <div className={styles.modalContainer}>
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIcon}>
              {modalStep === 1 && <FaUserAlt />}
              {modalStep === 2 && <FaUser />}
              {modalStep === 3 && <FaQuoteLeft />}
              {modalStep === 4 && <FaGamepad />}
              {modalStep === 5 && <FaTrophy />}
            </div>
            <div>
              <h3>
                {modalStep === 1 && 'Claim Your Gamer Tag'}
                {modalStep === 2 && 'Tell Us About You'}
                {modalStep === 3 && 'Share Your Story'}
                {modalStep === 4 && 'Choose Your Avatar'}
                {modalStep === 5 && 'All Set!'}
              </h3>
              <p className={styles.subtitle}>
                {modalStep === 1 && 'Pick a unique name to represent you in matches.'}
                {modalStep === 2 && 'Let us know your gender to personalize your experience.'}
                {modalStep === 3 && 'Tell us about yourself and your campus.'}
                {modalStep === 4 && 'Select a Dicebear avatar to complete your profile.'}
                {modalStep === 5 && 'Your profile is ready. Good luck and have fun!'}
              </p>
            </div>
          </div>
          <div className={styles.badge}><FaMagic /> Onboarding</div>
        </div>

        <div className={styles.stepper}>
          {[1, 2, 3, 4, 5].map((s, idx) => (
            <div key={s} className={`${styles.step} ${modalStep >= s ? styles.active : ''} ${modalStep > s ? styles.completed : ''}`}>
              <span>{s}</span>
              {idx < 4 && <div className={styles.connector} />}
            </div>
          ))}
        </div>

        {modalStep === 1 && (
          <form onSubmit={handleUsernameNext} className={`${styles.formBody} ${styles.stepContent}`}>
            {usernameError && (
              <div className={styles.errorMsg}>
                <strong>{usernameError}</strong>
              </div>
            )}
            <div className={styles.usernameRow}>
              <Input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyPress={inputRestriction.alphaNumeric}
                placeholder="Username"
                required
                floatingLabel
                icon={<FaUser />}
                error={usernameError || undefined}
              />
              <p className={styles.helpText}>
                Your username will be visible in competitions and leaderboards.
              </p>
            </div>
            <div className={styles.modalActionsCenter}>
              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                fullWidth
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
                {submitting ? 'Saving...' : 'Continue'}
              </Button>
            </div>
          </form>
        )}

        {modalStep === 2 && (
          <form onSubmit={handleGenderNext} className={`${styles.formBody} ${styles.stepContent}`}>
            {genderError && <p className={styles.errorMsg}>{genderError}</p>}
            <div className={styles.genderRow}>
              <Select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                options={GENDER_OPTIONS}
                placeholder="Select your gender"
                required
                floatingLabel
              />
              <p className={styles.helpText}>
                This helps us personalize your experience.
              </p>
            </div>
            <div className={styles.modalActionsCenter}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalStep(1)}
                size={isMobile ? 'md' : 'lg'}
                style={{ 
                  padding: isMobile ? '0.8rem 1.5rem' : '0.9rem 1.8rem', 
                  borderRadius: '10px' 
                }}
              >
                Back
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
                Continue
              </Button>
            </div>
          </form>
        )}

        {modalStep === 3 && (
          <form onSubmit={handleBioNext} className={`${styles.formBody} ${styles.stepContent}`}>
            {bioError && <p className={styles.errorMsg}>{bioError}</p>}
            {campusError && <p className={styles.errorMsg}>{campusError}</p>}
            <div className={styles.bioRow}>
              <Input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us about yourself (optional)"
                floatingLabel
                icon={<FaQuoteLeft />}
                style={{ marginBottom: '1rem' }}
              />
              <Select
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                options={CAMPUS_OPTIONS}
                placeholder="Select your campus"
                required
                floatingLabel
                style={{ marginBottom: '1rem' }}
              />
              <p className={styles.helpText}>
                Share a bit about yourself and select your campus.
                {bio && <span style={{ color: bio.length > 500 ? 'var(--error-color)' : 'var(--secondary-text)', marginLeft: '8px' }}>
                  ({bio.length}/500 characters)
                </span>}
              </p>
            </div>
            <div className={styles.modalActionsCenter}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalStep(2)}
                size={isMobile ? 'md' : 'lg'}
                style={{ 
                  padding: isMobile ? '0.8rem 1.5rem' : '0.9rem 1.8rem', 
                  borderRadius: '10px' 
                }}
              >
                Back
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
                Continue
              </Button>
            </div>
          </form>
        )}

        {modalStep === 4 && (
          <div className={`${styles.formBody} ${styles.stepContent}`}>
            {avatarError && <p className={styles.errorMsg}>{avatarError}</p>}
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
            <div className={styles.modalActions}>
              <Button 
                variant="outline" 
                onClick={() => setModalStep(3)} 
                size={isMobile ? 'md' : 'lg'}
                style={{ 
                  padding: isMobile ? '0.8rem 1.5rem' : '0.9rem 1.8rem', 
                  borderRadius: '10px' 
                }}
              >
                Back
              </Button>
              <Button
                variant="primary"
                disabled={submitting}
                onClick={handleAvatarNext}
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
                {submitting ? 'Saving...' : 'Finish'}
              </Button>
            </div>
          </div>
        )}

        {modalStep === 5 && (
          <div className={`${styles.completeBody} ${styles.stepContent}`}>
            <div className={styles.successIcon}><FaTrophy /></div>
            <h4 className={styles.headline}>You're All Set!</h4>
            <p className={styles.sub}>
              Your profile is ready. You can start exploring challenges now.
            </p>
            <div className={styles.summary}>
              <img src={selectedAvatar} alt="Avatar" className={styles.avatarMini} />
              <span>{username || 'Welcome!'}</span>
            </div>
            <div className={`${styles.modalActionsCenter} ${styles.ctaGroup}`}>
              <Button
                variant="primary"
                onClick={() => { setModalFading(true); setTimeout(() => { setModalFading(false); refreshProfile(); onClose?.(); }, 300); }}
                fullWidth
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
                Start Exploring
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentOnboardingModal; 