import React, { memo } from 'react';
import PropTypes from 'prop-types';
import styles from './Card.module.scss';

/**
 * Card component for displaying statistics and information
 * 
 * @param {Object} props - Component props
 * @param {string} props.title - Card title
 * @param {string|number} props.value - Card value to display
 * @param {React.ElementType} [props.Icon] - Icon component to display
 * @param {boolean} [props.loading=false] - Whether to show loading state
 * @param {string} [props.description] - Description text below the value
 * @param {string} [props.variant='default'] - Card variant (default, primary, success, warning, error, info)
 * @param {string} [props.size='md'] - Card size (sm, md, lg)
 * @param {Object} [props.style] - Custom inline styles
 */
const Card = ({ 
  title, 
  value, 
  Icon, 
  loading = false, 
  description = "", 
  variant = 'default',
  size = 'md',
  style = {}
}) => {
  const cardClasses = [
    styles.card,
    styles[`variant-${variant}`],
    styles[`size-${size}`]
  ].filter(Boolean).join(' ');

  return (
    <div className={cardClasses} style={style}>
      <div className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
        {Icon && <Icon className={styles.icon} />}
      </div>
      <div className={styles.value}>
        {loading ? (
          <div className={styles.spinnerContainer}>
            <div className={styles.spinner}></div>
          </div>
        ) : (
          value ?? "N/A"
        )}
      </div>
      {description && <span className={styles.description}>{description}</span>}
    </div>
  );
};

Card.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  Icon: PropTypes.elementType,
  loading: PropTypes.bool,
  description: PropTypes.string,
  variant: PropTypes.oneOf(['default', 'primary', 'success', 'warning', 'error', 'info']),
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  style: PropTypes.object
};

export default memo(Card);
