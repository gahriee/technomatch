import React from 'react';
import PropTypes from 'prop-types';
import styles from './Spinner.module.scss';

const Spinner = ({ size = 'md', label, centered = false }) => {
  return (
    <span className={`${styles.wrapper} ${centered ? styles.centered : ''}`}>
      <span className={`${styles.spinner} ${styles[size]}`} />
      {label ? <span className="label">{label}</span> : null}
    </span>
  );
};

Spinner.propTypes = {
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  label: PropTypes.string,
  centered: PropTypes.bool,
};

export default Spinner;

