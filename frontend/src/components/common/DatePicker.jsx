import React, { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import styles from "./DatePicker.module.scss";

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

function toYmd(date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseYmd(value) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

const DatePicker = ({ id, value, onChange, placeholder = "", label, required = false, hasError = false, min, max, floatingLabel = false }) => {
  const initialDate = parseYmd(value) || new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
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

  const selectedDate = useMemo(() => parseYmd(value), [value]);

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
    if (min && parseYmd(min) && date < parseYmd(min)) return true;
    if (max && parseYmd(max) && date > parseYmd(max)) return true;
    return false;
  };

  const handleSelect = (date) => {
    if (isDisabled(date)) return;
    onChange?.({ target: { value: toYmd(date) } });
    setOpen(false);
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
      {label && !floatingLabel && <label htmlFor={id} className={styles.topLabel}>{label}</label>}
      <div className={styles.inputContainer}>
        <button type="button" id={id} className={`${styles.input} ${hasError ? styles.error : ''} ${floatingLabel ? styles.floatingInput : ''}`} onClick={()=>setOpen((o)=>!o)}>
          {selectedDate ? selectedDate.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : placeholder}
        </button>
        {label && floatingLabel && (
          <label htmlFor={id} className={`${styles.floatingLabel} ${value ? styles.floatingLabelActive : ''}`}>
            {label}
          </label>
        )}
      </div>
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
              const isSelected = selectedDate && toYmd(selectedDate) === toYmd(c.date);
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
        </div>
      )}
    </div>
  );
};

DatePicker.propTypes = {
  id: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func,
  placeholder: PropTypes.string,
  label: PropTypes.string,
  required: PropTypes.bool,
  hasError: PropTypes.bool,
  min: PropTypes.string,
  max: PropTypes.string,
  floatingLabel: PropTypes.bool,
};

export default DatePicker;