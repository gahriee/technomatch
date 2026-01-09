import React, { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import styles from "./DateTimePicker.module.scss";

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

function toDateTimeString(date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  const h = `${date.getHours()}`.padStart(2, "0");
  const min = `${date.getMinutes()}`.padStart(2, "0");
  return `${y}-${m}-${d}T${h}:${min}`;
}

function parseDateTimeString(value) {
  if (!value) return null;
  const dt = new Date(value);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

const DateTimePicker = ({ id, value, onChange, placeholder = "Select date and time", label, required = false, hasError = false, min, max }) => {
  const initialDate = parseDateTimeString(value) || new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedTime, setSelectedTime] = useState({
    hours: initialDate.getHours(),
    minutes: initialDate.getMinutes()
  });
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

  const selectedDate = useMemo(() => parseDateTimeString(value), [value]);

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startWeekday = first.getDay(); // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const items = [];
    // Leading days from previous month
    for (let i = 0; i < startWeekday; i++) {
      const day = prevMonthDays - startWeekday + 1 + i;
      items.push({ label: day, offset: -1, date: new Date(viewYear, viewMonth - 1, day) });
    }
    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      items.push({ label: d, offset: 0, date: new Date(viewYear, viewMonth, d) });
    }
    // Trailing days to fill to multiple of 7
    const trailing = (7 - (items.length % 7)) % 7;
    for (let t = 1; t <= trailing; t++) {
      items.push({ label: t, offset: 1, date: new Date(viewYear, viewMonth + 1, t) });
    }
    return items;
  }, [viewYear, viewMonth]);

  const isDisabled = (date) => {
    if (min && parseDateTimeString(min) && date < parseDateTimeString(min)) return true;
    if (max && parseDateTimeString(max) && date > parseDateTimeString(max)) return true;
    return false;
  };

  const handleSelect = (date) => {
    if (isDisabled(date)) return;
    const newDateTime = new Date(date);
    newDateTime.setHours(selectedTime.hours, selectedTime.minutes, 0, 0);
    onChange?.({ target: { value: toDateTimeString(newDateTime) } });
    setOpen(false);
  };

  const handleTimeChange = (type, value) => {
    const newTime = { ...selectedTime, [type]: parseInt(value, 10) };
    setSelectedTime(newTime);
    
    if (selectedDate) {
      const newDateTime = new Date(selectedDate);
      newDateTime.setHours(newTime.hours, newTime.minutes, 0, 0);
      onChange?.({ target: { value: toDateTimeString(newDateTime) } });
    }
  };

  const gotoPrevMonth = () => {
    const m = viewMonth - 1;
    if (m < 0) { setViewMonth(11); setViewYear(viewYear - 1); } else { setViewMonth(m); }
  };
  const gotoNextMonth = () => {
    const m = viewMonth + 1;
    if (m > 11) { setViewMonth(0); setViewYear(viewYear + 1); } else { setViewMonth(m); }
  };

  return (
    <div className={styles.wrapper} ref={rootRef}>
      {label && <label htmlFor={id} className={styles.topLabel}>{label}</label>}
      <button type="button" id={id} className={`${styles.input} ${hasError ? styles.error : ''}`} onClick={()=>setOpen((o)=>!o)}>
        {selectedDate ? selectedDate.toLocaleDateString(undefined, { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }) : placeholder}
      </button>
      {open && (
        <div className={styles.popover} role="dialog" aria-modal="true">
          <div className={styles.header}>
            <button type="button" className={styles.nav} onClick={gotoPrevMonth} aria-label="Previous month">‹</button>
            <div className={styles.monthLabel}>{MONTH_NAMES[viewMonth]} {viewYear}</div>
            <button type="button" className={styles.nav} onClick={gotoNextMonth} aria-label="Next month">›</button>
          </div>
          <div className={styles.weekdays}>
            {['Su','Mo','Tu','We','Th','Fr','Sa'].map((d)=> (
              <div key={d} className={styles.weekday}>{d}</div>
            ))}
          </div>
          <div className={styles.grid}>
            {cells.map((c, idx) => {
              const isSelected = selectedDate && toDateTimeString(selectedDate) === toDateTimeString(c.date);
              const disabled = isDisabled(c.date);
              return (
                <button
                  type="button"
                  key={idx}
                  className={`${styles.cell} ${c.offset !== 0 ? styles.muted : ''} ${isSelected ? styles.selected : ''}`}
                  onClick={() => handleSelect(c.date)}
                  disabled={disabled}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
          <div className={styles.timeSection}>
            <div className={styles.timeLabel}>Time:</div>
            <div className={styles.timeInputs}>
              <select
                value={selectedTime.hours}
                onChange={(e) => handleTimeChange('hours', e.target.value)}
                className={styles.timeSelect}
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>
                    {i.toString().padStart(2, '0')}
                  </option>
                ))}
              </select>
              <div className={styles.timeSeparator}>:</div>
              <select
                value={selectedTime.minutes}
                onChange={(e) => handleTimeChange('minutes', e.target.value)}
                className={styles.timeSelect}
              >
                {Array.from({ length: 60 }, (_, i) => (
                  <option key={i} value={i}>
                    {i.toString().padStart(2, '0')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

DateTimePicker.propTypes = {
  id: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func,
  placeholder: PropTypes.string,
  label: PropTypes.string,
  required: PropTypes.bool,
  hasError: PropTypes.bool,
  min: PropTypes.string,
  max: PropTypes.string,
};

export default DateTimePicker;
