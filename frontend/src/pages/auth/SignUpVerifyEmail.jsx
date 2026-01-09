import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaEnvelope, FaCheck } from 'react-icons/fa';
import Button from '../../components/common/Button';
import ErrorMessage from '../../components/common/ErrorMessage';
import styles from './SignUp.module.scss';
import { apiRequest, storage } from '../../utils/apiRequests.jsx';
import { inputRestriction } from '../../utils/formUtils.jsx';

// Session management for signup flow
const signupSession = {
  getEmail: () => storage.get('signup_email'),
  setEmail: (email) => storage.set('signup_email', email),
  getProgress: () => storage.get('registration_progress'),
  setProgress: (stage) => storage.set('registration_progress', stage),
  clearSession: () => {
    storage.remove('signup_email');
    storage.remove('registration_progress');
  },
  hasValidSession: () => storage.has('signup_email')
};

const SignUpVerifyEmail = () => {
  // Form state
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  
  // Refs for input fields to manage focus
  const inputRefs = useRef([]);
  const navigate = useNavigate();

  // Handle input change for verification code
  const handleCodeChange = (index, value) => {
    // Allow any value - restriction is handled by onKeyPress
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    clearErrors('code');

    // Auto-focus next input field after entering a digit
    if (value && index < 5) {
      inputRefs.current[index + 1].focus();
    }
  };

  // Handle backspace key to move focus to previous input
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  // Handle paste event for verification code
  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      const newCode = pasted.split('').concat(Array(6 - pasted.length).fill(''));
      setCode(newCode);
      inputRefs.current[Math.min(pasted.length - 1, 5)].focus();
      e.preventDefault();
    }
  };

  // Clear local storage on sign in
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

  // API functions for verification
  const verifyEmail = async (data) => {
    return apiRequest('/api/signup/verify-email', data);
  };

  const resendVerification = async (data) => {
    return apiRequest('/api/signup/resend-verification', data);
  };

  // Submit verification code
  const handleSubmit = async (e) => {
    e.preventDefault();
    clearErrors();
    setLoading(true);

    // Check if session exists
    const email = signupSession.getEmail();
    if (!email) {
      setGeneralError('Session expired. Please start over.');
      setLoading(false);
      return;
    }

    // Validate code length
    const fullCode = code.join('');
    if (fullCode.length !== 6) {
      setErrors({ code: 'Please enter a 6-digit code' });
      setLoading(false);
      return;
    }

    try {
      // Verify email with code using the utility
      await verifyEmail({ email, code: fullCode });
      
      // Navigate to completion page
      navigate('/signup/completed');
    } catch (err) {
      // Handle verification errors
      if (err.type === 'badRequest') {
        setErrors({ code: err.message });
      } else {
        setGeneralError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // Resend verification code
  const handleResend = async (e) => {
    e.preventDefault();
    clearErrors();
    setLoading(true);

    // Check if session exists
    const email = signupSession.getEmail();
    if (!email) {
      setGeneralError('Session expired. Please start over.');
      setLoading(false);
      return;
    }

    try {
      // Request new verification code using the utility
      await resendVerification({ email });
      
      // Reset input fields
      setCode(['', '', '', '', '', '']);
      
      // Focus on the first input
      if (inputRefs.current[0]) {
        inputRefs.current[0].focus();
      }
      
      // Show success message
      setShowModal(true);
      setTimeout(() => setShowModal(false), 3000);
    } catch (err) {
      setGeneralError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.signupPage}>
      <div className={styles.container}>
        <div className={styles.signupCard}>
          <h2 className={styles.title}>Verify Your Email</h2>
          
          <div className={styles.emailIconContainer}>
            <FaEnvelope className={styles.emailIcon} />
            <p>Enter the 6-digit code sent to your email.</p>
          </div>
          
          <ErrorMessage errors={errors} generalError={generalError} />
          
          {/* Verification code form */}
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <div className={styles.codeInputs}>
                {code.map((digit, index) => (
                  <input
                    key={index}
                    type="text"
                    maxLength="1"
                    value={digit}
                    onChange={(e) => handleCodeChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onKeyPress={inputRestriction.numbersOnly}
                    onPaste={index === 0 ? handlePaste : null}
                    ref={(el) => (inputRefs.current[index] = el)}
                    className={`${styles.codeInput} ${errors.code ? styles.errorInput : ''}`}
                    required
                  />
                ))}
              </div>
            </div>
            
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
                  "Verify"
                )}
              </Button>
            </div>
          </form>
          
          {/* Resend code */}
          <div className={styles.resendContainer}>
            <p>
              Didn't receive a code?{' '}
              <button 
                onClick={handleResend} 
                disabled={loading}
                className={styles.resendButton}
              >
                Resend
              </button>
            </p>
          </div>
          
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
      
      {/* Success notification modal */}
      {showModal && (
        <div className={styles.modal}>
          <FaCheck style={{ marginRight: '0.5rem' }} /> Verification code resent!
        </div>
      )}
    </div>
  );
};

export default SignUpVerifyEmail;