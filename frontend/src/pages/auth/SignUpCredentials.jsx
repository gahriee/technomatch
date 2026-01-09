import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaInfoCircle, FaCheck, FaTimes } from 'react-icons/fa';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorMessage from '../../components/common/ErrorMessage';
import styles from './SignUp.module.scss';
import { apiRequest, storage } from '../../utils/apiRequests.jsx';

// Password strength levels configuration
const STRENGTH_LEVELS = [
  { label: 'Weak', color: '#FF4D4D', score: 1 },
  { label: 'Fair', color: '#FFA500', score: 2 },
  { label: 'Good', color: '#FFD700', score: 3 },
  { label: 'Strong', color: '#4CAF50', score: 4 },
];

// Session management for signup flow
const signupSession = {
  getEmail: () => storage.get('signup_email'),
  setEmail: (email) => storage.set('signup_email', email),
  getProgress: () => storage.get('registration_status'),
  setProgress: (stage) => storage.set('registration_status', stage),
  clearSession: () => {
    storage.remove('signup_email');
    storage.remove('registration_status');
  },
  hasValidSession: () => storage.has('signup_email')
};

const SignUpCredentials = () => {
  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Password UI state
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, color: '', label: 'None' });
  const [criteria, setCriteria] = useState({
    lengthCheck: false,
    upperCheck: false,
    lowerCheck: false,
    numberCheck: false,
    specialCheck: false,
  });
  
  const navigate = useNavigate();

  // Check password strength (for UI feedback only)
  const checkPasswordStrength = (password) => {
    const lengthCheck = password.length >= 8;
    const upperCheck = /[A-Z]/.test(password);
    const lowerCheck = /[a-z]/.test(password);
    const numberCheck = /\d/.test(password);
    const specialCheck = /[!@#$%^&*()_,.?":{}|<>]/.test(password);

    const criteriaChecks = { lengthCheck, upperCheck, lowerCheck, numberCheck, specialCheck };
    const score = Object.values(criteriaChecks).filter(Boolean).length;
    
    setCriteria(criteriaChecks);
    
    const strength = STRENGTH_LEVELS[Math.min(score - 1, 3)] || { label: 'Weak', color: '#FF4D4D', score: 0 };
    setPasswordStrength(strength);
  };

  // Event handlers
  const handleEmailChange = (e) => {
    const newEmail = e.target.value;
    setEmail(newEmail);
    clearErrors('email');
  };

  const handlePasswordChange = (e) => {
    const newPassword = e.target.value;
    setPassword(newPassword);
    checkPasswordStrength(newPassword);
    clearErrors('password');
  };

  const handleConfirmPasswordChange = (e) => {
    setConfirmPassword(e.target.value);
    clearErrors('confirmPassword');
  };

  const handleTermsChange = (e) => {
    setTermsAccepted(e.target.checked);
    clearErrors('terms_accepted');
  };

  const handleSignInClick = () => {
    signupSession.clearSession();
  };

  // Clear specific or all errors
  const clearErrors = (field) => {
    if (field) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    } else {
      setErrors({});
    }
    setGeneralError('');
  };

  // Submit credentials to server
  const submitCredentials = async (credentials) => {
    return apiRequest('/api/signup/credentials', credentials);
  };

  // Password requirements tooltip with live feedback
  const renderPasswordTooltip = () => (
    <div className={styles.tooltipContainer}>
      <FaInfoCircle className={styles.infoIcon} />
      <div className={styles.tooltipContent}>
        <ul>
          <li>
            {criteria.lengthCheck ? <FaCheck className={styles.checkIcon} /> : <FaTimes className={styles.timesIcon} />}
            At least 8 characters
          </li>
          <li>
            {criteria.upperCheck ? <FaCheck className={styles.checkIcon} /> : <FaTimes className={styles.timesIcon} />}
            1 uppercase letter
          </li>
          <li>
            {criteria.lowerCheck ? <FaCheck className={styles.checkIcon} /> : <FaTimes className={styles.timesIcon} />}
            1 lowercase letter
          </li>
          <li>
            {criteria.numberCheck ? <FaCheck className={styles.checkIcon} /> : <FaTimes className={styles.timesIcon} />}
            1 number
          </li>
          <li>
            {criteria.specialCheck ? <FaCheck className={styles.checkIcon} /> : <FaTimes className={styles.timesIcon} />}
            1 special character
          </li>
        </ul>
      </div>
    </div>
  );

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    clearErrors();
    setLoading(true);

    // Basic frontend validation
    if (password !== confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match' });
      setLoading(false);
      return;
    }

    try {
      // Send credentials to server for validation
      await submitCredentials({ 
        email, 
        password, 
        terms_accepted: termsAccepted 
      });
      
      // Store progress and navigate to next step
      signupSession.setEmail(email);
      signupSession.setProgress('credentials');
      navigate('/signup/information');
    } catch (err) {
      // Handle validation errors from backend
      if (err.type === 'validation') {
        setErrors(err.errors || {});
      } else {
        setGeneralError(err.message || 'Something went wrong');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.signupPage}>
      <div className={styles.container}>
        <div className={styles.signupCard}>
          <h2 className={styles.title}>Create Account</h2>
          
          <ErrorMessage errors={errors} generalError={generalError} />
          
          <form onSubmit={handleSubmit} className={styles.form}>
            {/* Email Field */}
            <div className={styles.formGroup}>
              <Input
                type="email"
                id="email"
                value={email}
                onChange={handleEmailChange}
                placeholder="Email Address (Gmail only)"
                required
                autoComplete="email"
                floatingLabel={true}
                hasError={!!errors.email}
                style={{ marginBottom: '1rem' }}
              />
            </div>

            {/* Password Field with Strength Indicator */}
            <div className={styles.formGroup}>
              <div className={styles.passwordField}>
                <Input
                  type="password"
                  id="password"
                  value={password}
                  onChange={handlePasswordChange}
                  placeholder="Password"
                  isPassword={true}
                  required
                  floatingLabel={true}
                  hasError={!!errors.password}
                  style={{ marginBottom: '0.5rem' }}
                />
                {renderPasswordTooltip()}
              </div>
              <div className={styles.passwordStrength}>
                <span>Password Strength: </span>
                <span className={styles.strengthLabel} style={{ color: passwordStrength.color }}>
                  {passwordStrength.label}
                </span>
              </div>
            </div>

            {/* Confirm Password Field */}
            <div className={styles.formGroup}>
              <Input
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={handleConfirmPasswordChange}
                placeholder="Confirm Password"
                isPassword={true}
                required
                floatingLabel={true}
                hasError={!!errors.confirmPassword}
                style={{ marginBottom: '1rem' }}
              />
            </div>

            {/* Terms and Conditions */}
            <div className={`${styles.termsContainer} ${errors.terms_accepted ? styles.termsError : ''}`}>
              <label className={styles.termsLabel}>
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={handleTermsChange}
                  className={styles.termsCheckbox}
                />
                <span className={styles.checkmark}></span>
                <span>
                  I agree to the <Link to="/terms" className={styles.termsLink}>Terms and Conditions</Link> and{' '}
                  <Link to="/privacy" className={styles.termsLink}>Privacy Policy</Link>
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <div className={styles.submitButton}>
              <Button 
                type="submit" 
                variant="primary" 
                disabled={loading}
                fullWidth
                style={{
                  padding: "0.9rem 1.8rem",
                  borderRadius: "8px", 
                  fontWeight: "600",
                  fontSize: "1rem"
                }}
                hoverEffect="shine"
              >
                {loading ? (
                  <span className={styles.spinner}></span>
                ) : (
                  "Next"
                )}
              </Button>
            </div>
          </form>
          
          <div className={styles.divider}>
            <span>or</span>
          </div>
          
          <div className={styles.loginPrompt}>
            <p>Already have an account?</p>
            <Button 
              as={Link} 
              to="/login" 
              variant="outline"
              fullWidth
              onClick={handleSignInClick}
              style={{ padding: "0.9rem 1.8rem" }}
              hoverEffect="color"
            >
              Sign In
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUpCredentials;