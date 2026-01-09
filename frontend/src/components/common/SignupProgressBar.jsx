import React from 'react';
import { useLocation } from 'react-router-dom';
import styles from './SignupProgressBar.module.scss';

const steps = [
  { id: 'credentials', label: 'Account', path: '/signup/credentials' },
  { id: 'information', label: 'Information', path: '/signup/information' },
  { id: 'verification', label: 'Verification', path: '/signup/verification' },
  { id: 'completed', label: 'Completed', path: '/signup/completed' },
];

const SignupProgressBar = () => {
  const location = useLocation();
  const currentPath = location.pathname;
  
  // Determine current step index
  let currentStepIndex = steps.findIndex(step => step.path === currentPath);
  
  // If we're on a non-recognized path, don't show the progress bar
  if (currentStepIndex === -1) {
    return null;
  }

  return (
    <div className={styles.progressBarContainer}>
      <div className={styles.progressBarWrapper}>
        <div 
          className={styles.progressBarFill} 
          style={{ width: `${(currentStepIndex + 1) * 100 / steps.length}%` }}
        />
        <div className={styles.stepsContainer}>
          {steps.map((step, index) => {
            const isActive = index <= currentStepIndex;
            const isCurrent = index === currentStepIndex;
            
            return (
              <div 
                key={step.id} 
                className={`${styles.step} ${isActive ? styles.active : ''} ${isCurrent ? styles.current : ''}`}
              >
                <div className={styles.stepCircle}>
                  {isActive && index < currentStepIndex ? (
                    <span className={styles.checkmark}>✓</span>
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </div>
                <div className={styles.stepLabel}>{step.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SignupProgressBar; 