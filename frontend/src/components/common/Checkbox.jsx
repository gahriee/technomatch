import React, { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { FaCheck } from 'react-icons/fa';
import styles from './Checkbox.module.scss';

/**
 * Checkbox component with consistent styling and support for different variants
 * 
 * @param {Object} props - Component props
 * @param {string} props.id - Checkbox ID attribute
 * @param {boolean} props.checked - Whether the checkbox is checked
 * @param {Function} props.onChange - Change handler function
 * @param {string} [props.label] - Label text to display
 * @param {string} [props.variant='checkbox'] - Checkbox variant (checkbox, switch)
 * @param {string} [props.size='md'] - Size preset (sm, md, lg)
 * @param {string} [props.labelPosition='right'] - Label position (left, right, top, bottom)
 * @param {boolean} [props.disabled=false] - Whether the checkbox is disabled
 * @param {boolean} [props.required=false] - Whether the checkbox is required
 * @param {string} [props.errorMessage] - Error message to display
 * @param {boolean} [props.hasError=false] - Whether the checkbox has an error
 * @param {Object} [props.style] - Custom inline styles
 * @param {string} [props.className] - Additional CSS classes
 */
const Checkbox = ({
  id,
  checked,
  onChange,
  label,
  variant = 'checkbox',
  size = 'md',
  labelPosition = 'right',
  disabled = false,
  required = false,
  errorMessage,
  hasError = false,
  style = {},
  className = '',
  ...props
}) => {
  const showErrorState = hasError || Boolean(errorMessage);
  
  // Handle change with proper event structure
  const handleChange = useCallback((e) => {
    if (disabled) return;
    onChange(e);
  }, [onChange, disabled]);

  // Determine CSS classes based on props
  const wrapperClasses = [
    styles.checkboxWrapper,
    styles[`size-${size}`] || '',
    styles[`variant-${variant}`] || '',
    showErrorState ? styles.error : '',
    disabled ? styles.disabled : '',
    styles[`labelPosition-${labelPosition}`] || '',
    className,
  ].filter(Boolean).join(' ');

  // Render checkbox or switch based on variant
  const renderInput = () => {
    if (variant === 'switch') {
      return (
        <div className={styles.switchContainer}>
          <input
            type="checkbox"
            id={id}
            checked={checked}
            onChange={handleChange}
            disabled={disabled}
            required={required}
            className={styles.switchInput}
            aria-invalid={showErrorState}
            aria-describedby={errorMessage ? `${id}-error` : undefined}
            {...props}
          />
          <label htmlFor={id} className={styles.switchTrack}>
            <span className={styles.switchHandle} />
          </label>
        </div>
      );
    }

    return (
      <div className={styles.checkboxContainer}>
        <input
          type="checkbox"
          id={id}
          checked={checked}
          onChange={handleChange}
          disabled={disabled}
          required={required}
          className={styles.checkboxInput}
          aria-invalid={showErrorState}
          aria-describedby={errorMessage ? `${id}-error` : undefined}
          {...props}
        />
        <label htmlFor={id} className={styles.checkmark}>
          {checked && <FaCheck className={styles.checkIcon} />}
        </label>
      </div>
    );
  };

  // Render label based on position
  const renderLabel = () => {
    if (!label) return null;

    const labelClasses = [
      styles.label,
      styles[`label-${labelPosition}`] || '',
    ].filter(Boolean).join(' ');

    return (
      <span className={labelClasses}>
        {label}
      </span>
    );
  };

  // Render error message
  const renderErrorMessage = () => {
    if (errorMessage) {
      return (
        <div className={styles.errorMessage} id={`${id}-error`}>
          {errorMessage}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={wrapperClasses} style={style}>
      {labelPosition === 'top' && renderLabel()}
      
      <div className={`${styles.inputContainer} ${labelPosition === 'left' ? styles.inputContainerLeft : ''}`}>
        {labelPosition === 'left' && renderLabel()}
        {renderInput()}
        {labelPosition === 'right' && renderLabel()}
      </div>
      
      {labelPosition === 'bottom' && renderLabel()}
      
      {renderErrorMessage()}
    </div>
  );
};

Checkbox.propTypes = {
  id: PropTypes.string.isRequired,
  checked: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string,
  variant: PropTypes.oneOf(['checkbox', 'switch']),
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  labelPosition: PropTypes.oneOf(['left', 'right', 'top', 'bottom']),
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  errorMessage: PropTypes.string,
  hasError: PropTypes.bool,
  style: PropTypes.object,
  className: PropTypes.string,
};

export default Checkbox;
