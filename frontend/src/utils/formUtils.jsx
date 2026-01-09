/**
 * Utility functions for form handling
 */

/**
 * Email validation functions
 */
export const emailValidation = {
  /**
   * Validates if an email is properly formatted
   * @param {string} email - Email address to validate
   * @returns {boolean} - True if email is valid
   */
  isValid: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },
  
  /**
   * Validates if an email is a Gmail address
   * @param {string} email - Email address to validate
   * @returns {boolean} - True if email is a Gmail address
   */
  isGmail: (email) => {
    return /@gmail\.com$/i.test(email);
  },
  
  /**
   * Validates if an email is from a specific domain
   * @param {string} email - Email address to validate
   * @param {string} domain - Domain to check (without @)
   * @returns {boolean} - True if email is from specified domain
   */
  isFromDomain: (email, domain) => {
    return new RegExp(`@${domain}$`, 'i').test(email);
  }
};

/**
 * Password validation functions
 */
export const passwordValidation = {
  /**
   * Checks password strength based on defined criteria
   * @param {string} password - Password to check
   * @returns {object} - Object containing boolean values for each criterion and overall score
   */
  checkStrength: (password) => {
    const lengthCheck = password.length >= 8;
    const upperCheck = /[A-Z]/.test(password);
    const lowerCheck = /[a-z]/.test(password);
    const numberCheck = /\d/.test(password);
    const specialCheck = /[!@#$%^&*()_,.?":{}|<>]/.test(password);

    const criteria = { lengthCheck, upperCheck, lowerCheck, numberCheck, specialCheck };
    const score = Object.values(criteria).filter(Boolean).length;
    
    return {
      ...criteria,
      score
    };
  },
  
  /**
   * Checks if passwords match
   * @param {string} password - Main password
   * @param {string} confirmPassword - Confirmation password
   * @returns {boolean} - True if passwords match
   */
  doPasswordsMatch: (password, confirmPassword) => {
    return password === confirmPassword;
  },
  
  /**
   * Gets a descriptive label for password strength
   * @param {number} score - Password strength score (1-5)
   * @returns {string} - Strength label
   */
  getStrengthLabel: (score) => {
    const labels = ['None', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
    return labels[Math.min(score, 5)];
  },
  
  /**
   * Checks if a password meets all strength criteria (score of 5)
   * @param {string} password - Password to check
   * @returns {boolean} - True if password meets all criteria
   */
  isStrong: (password) => {
    const strength = passwordValidation.checkStrength(password);
    return strength.score === 5;
  }
};

/**
 * Input restriction handlers
 * These functions can be used with onKeyPress to restrict input
 */
export const inputRestriction = {
  /**
   * Restricts input to numeric characters only
   * @param {Event} e - KeyboardEvent
   */
  numbersOnly: (e) => {
    // Allow only digit keys and control keys
    const isDigit = /^\d$/.test(e.key);
    const isControl = e.ctrlKey || e.altKey || e.metaKey || 
                     ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key);
    
    if (!isDigit && !isControl) {
      e.preventDefault();
    }
  },
  
  /**
   * Restricts input to alphabetic characters only
   * @param {Event} e - KeyboardEvent
   */
  alphaOnly: (e) => {
    // Allow only letter keys and control keys
    const isLetter = /^[a-zA-Z]$/.test(e.key);
    const isControl = e.ctrlKey || e.altKey || e.metaKey || 
                     ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key);
    
    if (!isLetter && !isControl) {
      e.preventDefault();
    }
  },
  
  /**
   * Restricts input to alphanumeric characters only
   * @param {Event} e - KeyboardEvent
   */
  alphaNumeric: (e) => {
    // Allow only letter, digit keys and control keys
    const isAlphaNumeric = /^[a-zA-Z0-9]$/.test(e.key);
    const isControl = e.ctrlKey || e.altKey || e.metaKey || 
                     ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key);
    
    if (!isAlphaNumeric && !isControl) {
      e.preventDefault();
    }
  },
  
  /**
   * Restricts input to alphabetic characters and spaces
   * @param {Event} e - KeyboardEvent
   */
  alphaWithSpaces: (e) => {
    // Allow only letter keys, spaces, and control keys
    const isLetterOrSpace = /^[a-zA-Z ]$/.test(e.key);
    const isControl = e.ctrlKey || e.altKey || e.metaKey || 
                     ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key);
    
    if (!isLetterOrSpace && !isControl) {
      e.preventDefault();
    }
  }
};

/**
 * Form error handling functions
 */
export const formErrorHandling = {
  /**
   * Formats validation errors from API response
   * @param {object} validationErrors - Error object from API
   * @param {object} initialErrorState - Initial error state object
   * @returns {object} - Formatted error object
   */
  formatValidationErrors: (validationErrors, initialErrorState) => {
    const formattedErrors = { ...initialErrorState };
    
    // Extract error messages for each field
    Object.entries(validationErrors).forEach(([field, messages]) => {
      if (field in formattedErrors) {
        formattedErrors[field] = Array.isArray(messages) ? messages[0] : messages;
      } else {
        // If field doesn't exist in error state, add to general error
        formattedErrors.general = 'Validation failed. Please check your input.';
      }
    });
    
    return formattedErrors;
  },
  
  /**
   * Creates an initial error state object with empty strings
   * @param {Array} fields - Array of field names
   * @returns {object} - Initial error state object
   */
  createInitialErrorState: (fields) => {
    const errorState = { general: '' };
    fields.forEach(field => {
      errorState[field] = '';
    });
    return errorState;
  },
  
  /**
   * Clears all errors in the error state
   * @param {object} errorState - Current error state
   * @returns {object} - Cleared error state
   */
  clearErrors: (errorState) => {
    const clearedErrors = {};
    Object.keys(errorState).forEach(key => {
      clearedErrors[key] = '';
    });
    return clearedErrors;
  }
};

/**
 * Time formatting functions
 */
export const timeFormatting = {
  /**
   * Converts 24-hour time format to 12-hour format with AM/PM
   * @param {string} time24 - Time in 24-hour format (HH:MM)
   * @returns {string} - Time in 12-hour format with AM/PM
   */
  to12Hour: (time24) => {
    if (!time24) return '';
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  },
  
  /**
   * Converts 12-hour time format to 24-hour format
   * @param {string} time12 - Time in 12-hour format (H:MM AM/PM)
   * @returns {string} - Time in 24-hour format (HH:MM)
   */
  to24Hour: (time12) => {
    if (!time12) return '';
    const [time, period] = time12.split(' ');
    const [hours, minutes] = time.split(':');
    let hour24 = parseInt(hours, 10);
    
    if (period === 'AM' && hour24 === 12) {
      hour24 = 0;
    } else if (period === 'PM' && hour24 !== 12) {
      hour24 += 12;
    }
    
    return `${hour24.toString().padStart(2, '0')}:${minutes}`;
  }
};

// For backward compatibility
export const isGmail = emailValidation.isGmail;
export const checkPasswordStrength = passwordValidation.checkStrength; 