import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import styles from "./TimePicker.module.scss";

function toTimeString(hours, minutes) {
  const h = `${hours}`.padStart(2, "0");
  const m = `${minutes}`.padStart(2, "0");
  return `${h}:${m}`;
}

function parseTimeString(value) {
  if (!value) return { hours: 0, minutes: 0 };
  
  // Parse 24-hour format (e.g., "13:30")
  const timeMatch = value.match(/(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    const hours = parseInt(timeMatch[1], 10);
    const minutes = parseInt(timeMatch[2], 10);
    return { hours, minutes };
  }
  
  // Fallback
  return { hours: 0, minutes: 0 };
}

const TimePicker = ({ id, value, onChange, placeholder = "", label, required = false, hasError = false, floatingLabel = false }) => {
  const [open, setOpen] = useState(false);
  const [selectedTime, setSelectedTime] = useState(parseTimeString(value));
  const rootRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const handleEsc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleTimeChange = (type, value) => {
    const newTime = { ...selectedTime, [type]: parseInt(value, 10) };
    setSelectedTime(newTime);
    onChange?.({ target: { value: toTimeString(newTime.hours, newTime.minutes) } });
    setOpen(false);
  };

  return (
    <div className={styles.wrapper} ref={rootRef}>
      {label && !floatingLabel && <label htmlFor={id} className={styles.topLabel}>{label}</label>}
      <div className={styles.inputContainer}>
        <button type="button" id={id} className={`${styles.input} ${hasError ? styles.error : ''} ${floatingLabel ? styles.floatingInput : ''}`} onClick={()=>setOpen((o)=>!o)}>
          {value ? value : placeholder}
        </button>
        {label && floatingLabel && (
          <label htmlFor={id} className={`${styles.floatingLabel} ${value ? styles.floatingLabelActive : ''}`}>
            {label}
          </label>
        )}
      </div>
      {open && (
        <div className={styles.popover} role="dialog" aria-modal="true">
          <div className={styles.timeSection}>
            <div className={styles.timeInputs}>
              <div className={styles.timeInputGroup}>
                <div className={styles.timeLabel}>Hour</div>
                <div className={styles.timeDropdown}>
                  {Array.from({ length: 24 }, (_, i) => (
                    <div
                      key={i}
                      className={`${styles.timeOption} ${selectedTime.hours === i ? styles.selected : ''}`}
                      onClick={() => handleTimeChange('hours', i)}
                    >
                      {i.toString().padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>
              <div className={styles.timeSeparator}>:</div>
              <div className={styles.timeInputGroup}>
                <div className={styles.timeLabel}>Minute</div>
                <div className={styles.timeDropdown}>
                  {Array.from({ length: 60 }, (_, i) => (
                    <div
                      key={i}
                      className={`${styles.timeOption} ${selectedTime.minutes === i ? styles.selected : ''}`}
                      onClick={() => handleTimeChange('minutes', i)}
                    >
                      {i.toString().padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

TimePicker.propTypes = {
  id: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func,
  placeholder: PropTypes.string,
  label: PropTypes.string,
  required: PropTypes.bool,
  hasError: PropTypes.bool,
  floatingLabel: PropTypes.bool,
};

export default TimePicker;
