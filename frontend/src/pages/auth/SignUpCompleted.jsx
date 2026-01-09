import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaCheckCircle, FaSignInAlt } from 'react-icons/fa';
import Button from '../../components/common/Button';
import styles from './SignUp.module.scss';

// Success icon style for reuse
const SUCCESS_ICON_STYLE = { 
  fontSize: '4rem', 
  color: 'var(--success-color)', 
  margin: '0 auto 1.5rem', 
  display: 'block' 
};

const SignUpCompleted = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Auto-redirect to login page after 5 seconds
    const timer = setTimeout(() => {
      navigate('/login');
    }, 5000);
    
    // Clear any registration data from localStorage
    localStorage.removeItem('signup_email');
    localStorage.removeItem('registration_status');
    
    // Cleanup timer on component unmount
    return () => clearTimeout(timer);
  }, [navigate]);

  // Handle manual navigation to login
  const handleLoginClick = () => {
    navigate('/login');
  };

  return (
    <div className={styles.signupPage}>
      <div className={styles.container}>
        <div className={styles.signupCard}>
          <h2 className={styles.title}>Account Created!</h2>
          
          {/* Success message section */}
          <div className={styles.successMessage}>
            <FaCheckCircle className={styles.successIcon} />
            <p>Congratulations! Your account has been successfully created.</p>
            <p>You'll be redirected to the login page in a few seconds, or click below to go there now.</p>
          </div>
          
          {/* Login button */}
          <div className={styles.submitButton}>
            <Button 
              type="button" 
              variant="primary" 
              onClick={handleLoginClick}
              fullWidth
              style={{
                padding: "0.9rem 1.8rem",
                borderRadius: "8px", 
                fontWeight: "600",
                fontSize: "1rem"
              }}
              hoverEffect="shine"
            >
              <FaSignInAlt style={{ marginRight: '0.5rem' }} />
              Go to Login
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUpCompleted;