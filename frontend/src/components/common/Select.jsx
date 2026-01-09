import React, { useState, useRef, useEffect, useCallback } from "react";
import PropTypes from "prop-types";
import { IoIosArrowUp, IoIosArrowDown } from "react-icons/io";
import styles from "./Select.module.scss";

/**
 * Enhanced Select component with flexible styling
 * 
 * @param {Object} props - Component props
 * @param {string} props.id - Select ID attribute
 * @param {string} props.value - Selected value
 * @param {Function} props.onChange - Change handler function
 * @param {Array} props.options - Array of options [{value: string, label: string}]
 * @param {string} [props.placeholder] - Select placeholder text
 * @param {boolean} [props.hasError=false] - Whether the select has an error (for highlighting)
 * @param {string} [props.errorMessage] - Error message to display
 * @param {boolean} [props.disabled=false] - Whether the select is disabled
 * @param {boolean} [props.required=false] - Whether the select is required
 * @param {boolean} [props.enableSearch=false] - Whether to enable search functionality
 * @param {string} [props.size='md'] - Size preset (sm, md, lg)
 * @param {Object} [props.style] - Custom inline styles for the component
 * @param {Object} [props.inputStyle] - Custom inline styles for the input element
 * @param {Object} [props.dropdownStyle] - Custom inline styles for the dropdown
 * @param {Object} [props.optionStyle] - Custom inline styles for the options
 * @param {string} [props.variant='default'] - Select variant (default, success, warning, error)
 * @param {boolean} [props.floatingLabel=false] - Whether to use floating label style
 * @param {React.ReactNode} [props.icon] - Icon to display on the left side
 * @param {Function} [props.onIconClick] - Function to call when the icon is clicked
 * @param {React.ReactNode} [props.iconTooltip] - Tooltip content to display on icon hover
 */
const Select = ({
  id,
  value = "",
  onChange,
  options = [],
  placeholder = "",
  hasError = false,
  errorMessage = "",
  disabled = false,
  required = false,
  enableSearch = false,
  size = 'md',
  style = {},
  inputStyle = {},
  dropdownStyle = {},
  optionStyle = {},
  variant = 'default',
  floatingLabel = false,
  icon,
  onIconClick,
  iconTooltip,
  ...props
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const optionsRef = useRef(null);

  // Ensure options is always an array
  const safeOptions = Array.isArray(options) ? options : [];

  // Determine if the select has a value
  const isFilled = !!value;

  // Get selected option
  const selectedOption = safeOptions.find(option => option.value === value);

  // Determine input display value
  const inputValue = isOpen && enableSearch ? search : selectedOption?.label || "";

  // Toggle dropdown
  const toggleDropdown = useCallback(() => {
    if (disabled) return;
    setIsOpen(prev => !prev);
    setHighlightedIndex(-1);
    if (!isOpen) {
      inputRef.current?.focus();
    }
  }, [disabled, isOpen]);

  // Select an option
  const selectOption = useCallback((option) => {
    if (!option || option.disabled) return;
    onChange({ target: { value: option.value } });
    setIsOpen(false);
    setSearch("");
    setHighlightedIndex(-1);
  }, [onChange]);

  // Handle search input
  const handleSearchChange = useCallback((e) => {
    const newSearch = e.target.value;
    setSearch(newSearch);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter options based on search
  const filteredOptions = search 
    ? safeOptions.filter(option => 
        option.label.toLowerCase().includes(search.toLowerCase())
      )
    : safeOptions;

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e) => {
    if (!isOpen && e.key === "Enter") {
      setIsOpen(true);
      inputRef.current?.focus();
      return;
    }
    if (e.key === "Escape") {
      setIsOpen(false);
      setSearch("");
      setHighlightedIndex(-1);
      inputRef.current?.blur();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex(prev => {
        let next = prev + 1;
        while (next < filteredOptions.length && filteredOptions[next].disabled) {
          next++;
        }
        return next < filteredOptions.length ? next : prev;
      });
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex(prev => {
        let next = prev - 1;
        while (next >= 0 && filteredOptions[next].disabled) {
          next--;
        }
        return next >= 0 ? next : -1;
      });
    }
    if (e.key === "Enter" && highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
      e.preventDefault();
      if (!filteredOptions[highlightedIndex].disabled) {
        selectOption(filteredOptions[highlightedIndex]);
      }
    }
  }, [isOpen, filteredOptions, highlightedIndex, selectOption]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && optionsRef.current && optionsRef.current.children[highlightedIndex]) {
      const highlighted = optionsRef.current.children[highlightedIndex];
      highlighted.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [isOpen, highlightedIndex]);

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
    hasError ? styles.error : '',
    disabled ? styles.disabled : '',
    styles[variant],
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={wrapperClasses}
      ref={containerRef}
      onKeyDown={handleKeyDown}
      role="combobox"
      aria-expanded={isOpen}
      aria-haspopup="listbox"
      aria-invalid={hasError}
      style={style}
    >
      <div className={styles.selectWrapper} onClick={toggleDropdown}>
        {renderCustomIcon()}
        <input
          id={id}
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleSearchChange}
          placeholder={floatingLabel ? "" : placeholder}
          className={`${styles.selectInput} ${isFilled ? styles.filled : ''}`}
          readOnly={!enableSearch}
          aria-autocomplete="list"
          aria-controls="select-options"
          required={required}
          disabled={disabled}
          tabIndex={disabled ? -1 : 0}
          style={inputStyle}
          {...props}
        />
        {floatingLabel && placeholder && (
          <span className={`${styles.placeholder} ${(isFilled || isOpen) ? styles.active : ''}`}>
            {placeholder}
          </span>
        )}
        <span className={styles.selectArrow}>
          {isOpen ? <IoIosArrowUp /> : <IoIosArrowDown />}
        </span>
      </div>
      {isOpen && (
        <ul
          className={styles.selectOptions}
          id="select-options"
          role="listbox"
          ref={optionsRef}
          style={dropdownStyle}
        >
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option, index) => (
              <li
                key={option.value || "empty"}
                className={`${styles.selectOption} 
                  ${index === highlightedIndex ? styles.highlighted : ''} 
                  ${value === option.value ? styles.selected : ''} 
                  ${option.disabled ? styles.optionDisabled : ''}`}
                onClick={() => selectOption(option)}
                role="option"
                aria-selected={value === option.value}
                aria-disabled={option.disabled}
                data-index={index}
                style={optionStyle}
              >
                {option.label}
              </li>
            ))
          ) : (
            <li className={styles.selectOptionEmpty}>
              No options found
            </li>
          )}
        </ul>
      )}
      {errorMessage && <div className={styles.errorMessage}>{errorMessage}</div>}
    </div>
  );
};

Select.propTypes = {
  id: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      disabled: PropTypes.bool
    })
  ).isRequired,
  placeholder: PropTypes.string,
  hasError: PropTypes.bool,
  errorMessage: PropTypes.string,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  enableSearch: PropTypes.bool,
  size: PropTypes.oneOf(['sm','md','lg']),
  style: PropTypes.object,
  inputStyle: PropTypes.object,
  dropdownStyle: PropTypes.object,
  optionStyle: PropTypes.object,
  variant: PropTypes.oneOf(['default', 'success', 'warning', 'error']),
  floatingLabel: PropTypes.bool,
  icon: PropTypes.node,
  onIconClick: PropTypes.func,
  iconTooltip: PropTypes.node
};

export default Select;
