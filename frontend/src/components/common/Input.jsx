import React, { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { IoIosArrowUp, IoIosArrowDown } from "react-icons/io";
import styles from './Input.module.scss';

/**
 * @param {Object} props - Component props
 * @param {string} props.id - Input ID attribute
 * @param {string} props.type - Input type (text, email, password, number, etc.)
 * @param {string} props.value - Input value
 * @param {Function} props.onChange - Change handler function
 * @param {string} [props.placeholder] - Input placeholder text
 * @param {React.ReactNode} [props.icon] - Icon to display on the right side
 * @param {Function} [props.onIconClick] - Function to call when the icon is clicked
 * @param {React.ReactNode} [props.iconTooltip] - Tooltip content to display on icon hover
 * @param {boolean} [props.required=false] - Whether the input is required
 * @param {boolean} [props.disabled=false] - Whether the input is disabled
 * @param {boolean} [props.preventSpaces=false] - Whether to prevent spaces in the input
 * @param {boolean} [props.isPassword=false] - Whether this is a special password input with show/hide toggle
 * @param {string} [props.errorMessage] - Error message to display
 * @param {boolean} [props.hasError=false] - Whether the input has an error (for highlighting)
 * @param {string} [props.variant='default'] - Input variant (default, success, warning, error)
 * @param {string} [props.size='md'] - Size preset (sm, md, lg)
 * @param {Object} [props.style] - Custom inline styles for the component
 * @param {boolean} [props.floatingLabel=false] - Whether to use a floating label style
 * @param {number} [props.min] - Minimum value for number inputs
 * @param {number} [props.max] - Maximum value for number inputs
 */
const Input = ({
  id,
  type = 'text',
  value,
  onChange,
  placeholder,
  icon,
  onIconClick,
  iconTooltip,
  required = false,
  disabled = false,
  preventSpaces = false,
  isPassword = false,
  errorMessage,
  hasError = false,
  variant = 'default',
  size = 'md',
  style = {},
  floatingLabel = false,
  min,
  max,  
  autoComplete,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isValueEmpty = value === '';
  const showErrorState = hasError || Boolean(errorMessage);
  
  // Prevent spaces in input if needed
  const handleKeyDown = (e) => {
    if (preventSpaces && e.key === " ") {
      e.preventDefault();
    }
    
    // Call any additional onKeyDown handler from props
    if (props.onKeyDown) {
      props.onKeyDown(e);
    }
  };

  // Handle focus and blur for floating label
  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => setIsFocused(false), []);

  // Handle password visibility toggle
  const togglePasswordVisibility = () => {
    setShowPassword(prev => !prev);
  };

  // Handle number increment/decrement
  const handleIncrement = useCallback(() => {
    if (type !== "number" || disabled) return;
    
    const newValue = Math.min(parseFloat(value || 0) + 1, max !== undefined ? max : Infinity);
    onChange({ target: { value: newValue.toString() } });
  }, [type, disabled, value, max, onChange]);
  
  const handleDecrement = useCallback(() => {
    if (type !== "number" || disabled) return;
    
    const newValue = Math.max(parseFloat(value || 0) - 1, min !== undefined ? min : -Infinity);
    onChange({ target: { value: newValue.toString() } });
  }, [type, disabled, value, min, onChange]);

  // Determine the actual input type (for password fields with visibility toggle)
  const actualType = isPassword ? (showPassword ? 'text' : 'password') : type;
  
  // Determine CSS classes based on props
  const wrapperClasses = [
    floatingLabel ? styles.inputContainer : styles.inputWrapper,
    styles[`size-${size}`] || '',
    showErrorState ? styles.error : '',
    disabled ? styles.disabled : '',
    styles[variant],
    type === 'number' ? styles.numberInputContainer : '',
  ].filter(Boolean).join(' ');
  
  const inputClasses = [
    floatingLabel ? styles.floatingInput : '',
    type === 'number' ? styles.numberInput : '',
  ].filter(Boolean).join(' ');
  
  // Render password toggle icon
  const renderPasswordIcon = () => {
    if (isPassword) {
      return (
        <button
          type="button"
          className={styles.inputIcon}
          onClick={togglePasswordVisibility}
          tabIndex="-1"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <FaEyeSlash /> : <FaEye />}
        </button>
      );
    }
    return null;
  };

  // Render custom icon
  const renderCustomIcon = () => {
    if (!isPassword && icon) {
      return (
        <span 
          className={`${styles.inputIcon} ${iconTooltip ? styles.hasTooltip : ''}`}
          onClick={onIconClick} 
          role={onIconClick ? "button" : undefined}
          tabIndex={onIconClick ? 0 : undefined}
        >
          {icon}
          {iconTooltip && (
            <div className={styles.iconTooltip}>
              {iconTooltip}
            </div>
          )}
        </span>
      );
    }
    return null;
  };
  
  // Render number controls
  const renderNumberControls = () => {
    if (type === "number") {
      return (
        <div className={styles.numberControls}>
          <button 
            type="button" 
            onClick={handleIncrement} 
            tabIndex="-1"
            className={styles.numberButton}
            disabled={disabled || (max !== undefined && parseFloat(value || 0) >= max)}
          >
            <IoIosArrowUp />
          </button>
          <button 
            type="button" 
            onClick={handleDecrement} 
            tabIndex="-1"
            className={styles.numberButton}
            disabled={disabled || (min !== undefined && parseFloat(value || 0) <= min)}
          >
            <IoIosArrowDown />
          </button>
        </div>
      );
    }
    return null;
  };

  // Render floating label
  const renderFloatingLabel = () => {
    if (floatingLabel && placeholder) {
      return (
        <span
          className={`${styles.placeholder} ${(isFocused || !isValueEmpty) ? styles.active : ''}`}
        >
          {placeholder}
        </span>
      );
    }
    return null;
  };
  
  // Render error message
  const renderErrorMessage = () => {
    if (errorMessage) {
      return <div className={styles.errorMessage}>{errorMessage}</div>;
    }
    return null;
  };

  return (
    <div className={wrapperClasses} style={style}>
      <input
        type={actualType}
        id={id}
        value={value}
        onChange={onChange}
        placeholder={floatingLabel ? "" : placeholder}
        required={required}
        disabled={disabled}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        autoComplete={autoComplete}
        className={inputClasses}
        min={min}
        max={max}
        {...props}
      />
      {renderFloatingLabel()}
      {renderPasswordIcon()}
      {renderCustomIcon()}
      {renderNumberControls()}
      {renderErrorMessage()}
    </div>
  );
};

Input.propTypes = {
  id: PropTypes.string.isRequired,
  type: PropTypes.string,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  icon: PropTypes.node,
  onIconClick: PropTypes.func,
  iconTooltip: PropTypes.node,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  preventSpaces: PropTypes.bool,
  isPassword: PropTypes.bool,
  errorMessage: PropTypes.string,
  hasError: PropTypes.bool,
  variant: PropTypes.oneOf(['default', 'success', 'warning', 'error']),
  size: PropTypes.oneOf(['sm','md','lg']),
  style: PropTypes.object,
  floatingLabel: PropTypes.bool,
  min: PropTypes.number,
  max: PropTypes.number,
  autoComplete: PropTypes.string,
};

export default Input; 