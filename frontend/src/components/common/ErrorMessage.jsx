import React from 'react';
import PropTypes from 'prop-types';
import styles from './ErrorMessage.module.scss';

/**
 * Error message component that displays validation errors
 * 
 * @param {Object} props - Component props
 * @param {Object} props.errors - Object containing error messages by field name
 * @param {string} [props.generalError] - General error message
 * @param {string} [props.variant='default'] - Error message variant (default, compact)
 */
const ErrorMessage = ({ errors, generalError, variant = 'default' }) => {
  // Check if there are any errors to display
  const hasErrors = generalError || Object.values(errors).some(error => error);
  
  if (!hasErrors) return null;
  
  // Get all error messages to display
  const errorMessages = [];
  
  // Add general error if present
  if (generalError) {
    errorMessages.push({ field: 'general', message: generalError });
  }
  
  // Add field-specific errors
  Object.entries(errors).forEach(([field, message]) => {
    if (message) {
      errorMessages.push({ field, message });
    }
  });

  return (
    <div className={`${styles.errorContainer} ${styles[variant]}`}>
      <span className={styles.errorIcon}>!</span>
      {errorMessages.length === 1 ? (
        // Single error message
        <p className={styles.errorText}>{errorMessages[0].message}</p>
      ) : (
        // Multiple error messages
        <ul className={styles.errorList}>
          {errorMessages.map((error, index) => (
            <li key={error.field || index} className={styles.errorItem}>
              {error.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

ErrorMessage.propTypes = {
  errors: PropTypes.object,
  generalError: PropTypes.string,
  variant: PropTypes.oneOf(['default', 'compact']),
};

ErrorMessage.defaultProps = {
  errors: {},
  variant: 'default',
};

export default ErrorMessage; 