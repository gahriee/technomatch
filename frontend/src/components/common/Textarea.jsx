import React, { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import styles from './Textarea.module.scss';

/**
 * Textarea component with floating label support and consistent styling with Input component
 * 
 * @param {Object} props - Component props
 * @param {string} props.id - Textarea ID attribute
 * @param {string} props.value - Textarea value
 * @param {Function} props.onChange - Change handler function
 * @param {string} [props.placeholder] - Textarea placeholder text
 * @param {boolean} [props.required=false] - Whether the textarea is required
 * @param {boolean} [props.disabled=false] - Whether the textarea is disabled
 * @param {string} [props.errorMessage] - Error message to display
 * @param {boolean} [props.hasError=false] - Whether the textarea has an error (for highlighting)
 * @param {string} [props.variant='default'] - Textarea variant (default, success, warning, error)
 * @param {string} [props.size='md'] - Size preset (sm, md, lg)
 * @param {Object} [props.style] - Custom inline styles for the component
 * @param {boolean} [props.floatingLabel=false] - Whether to use a floating label style
 * @param {number} [props.rows=4] - Number of rows for the textarea
 * @param {number} [props.minRows=2] - Minimum number of rows
 * @param {number} [props.maxRows=10] - Maximum number of rows
 * @param {boolean} [props.autoResize=false] - Whether to auto-resize based on content
 * @param {React.ReactNode} [props.icon] - Icon to display on the right side
 * @param {Function} [props.onIconClick] - Function to call when the icon is clicked
 * @param {React.ReactNode} [props.iconTooltip] - Tooltip content to display on icon hover
 */
const Textarea = ({
  id,
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  errorMessage,
  hasError = false,
  variant = 'default',
  size = 'md',
  style = {},
  floatingLabel = false,
  rows = 4,
  minRows = 2,
  maxRows = 10,
  autoResize = false,
  icon,
  onIconClick,
  iconTooltip,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const isValueEmpty = value === '';
  const showErrorState = hasError || Boolean(errorMessage);
  
  // Handle focus and blur for floating label
  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => setIsFocused(false), []);

  // Handle auto-resize
  const handleChange = useCallback((e) => {
    if (autoResize) {
      const textarea = e.target;
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      const lineHeight = parseInt(getComputedStyle(textarea).lineHeight, 10) || 20;
      const minHeight = lineHeight * minRows;
      const maxHeight = lineHeight * maxRows;
      
      textarea.style.height = `${Math.min(Math.max(scrollHeight, minHeight), maxHeight)}px`;
    }
    
    onChange(e);
  }, [onChange, autoResize, minRows, maxRows]);
  
  // Render custom icon
  const renderCustomIcon = () => {
    if (icon) {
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

  // Determine CSS classes based on props
  const wrapperClasses = [
    floatingLabel ? styles.inputContainer : styles.inputWrapper,
    styles[`size-${size}`] || '',
    showErrorState ? styles.error : '',
    disabled ? styles.disabled : '',
    styles[variant],
  ].filter(Boolean).join(' ');
  
  const textareaClasses = [
    floatingLabel ? styles.floatingTextarea : '',
    autoResize ? styles.autoResize : '',
  ].filter(Boolean).join(' ');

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
      <textarea
        id={id}
        value={value}
        onChange={handleChange}
        placeholder={floatingLabel ? "" : placeholder}
        required={required}
        disabled={disabled}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={textareaClasses}
        rows={autoResize ? minRows : rows}
        {...props}
      />
      {renderFloatingLabel()}
      {renderCustomIcon()}
      {renderErrorMessage()}
    </div>
  );
};

Textarea.propTypes = {
  id: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  errorMessage: PropTypes.string,
  hasError: PropTypes.bool,
  variant: PropTypes.oneOf(['default', 'success', 'warning', 'error']),
  size: PropTypes.oneOf(['sm','md','lg']),
  style: PropTypes.object,
  floatingLabel: PropTypes.bool,
  rows: PropTypes.number,
  minRows: PropTypes.number,
  maxRows: PropTypes.number,
  autoResize: PropTypes.bool,
  icon: PropTypes.node,
  onIconClick: PropTypes.func,
  iconTooltip: PropTypes.node,
};

export default Textarea;
