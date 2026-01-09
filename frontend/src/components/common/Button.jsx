import React from 'react';
import PropTypes from 'prop-types';
import styles from './Button.module.scss';

/**
 * Button component with inline styling support
 * 
 * @param {Object} props - Component props
 * @param {string} [props.variant='primary'] - Button variant (primary, secondary, success, warning, error, info, neutral, outline, text, outline-*, text-*)
 * @param {string} [props.size='md'] - Button size (sm, md, lg)
 * @param {boolean} [props.fullWidth=false] - Whether button should take full width
 * @param {React.ElementType} [props.as=button] - Element to render as
 * @param {boolean} [props.disabled=false] - Whether button is disabled
 * @param {string} [props.hoverEffect='standard'] - Button hover effect (standard, shine)
 * @param {Object} [props.style] - Custom inline styles
 * @param {Function} [props.onClick] - Click handler
 * @param {React.ReactNode} props.children - Button content
 */
const Button = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  as: Component = 'button',
  disabled = false,
  hoverEffect = 'standard',
  style = {},
  onClick,
  children,
  ...props
}) => {
  const buttonClass = `
    ${styles.button}
    ${styles[`button-${variant}`] || ''}
    ${styles[`size-${size}`] || ''}
    ${fullWidth ? styles.fullWidth : ''}
    ${disabled ? styles.disabled : ''}
    ${hoverEffect === 'shine' ? styles.shineEffect : ''}
  `;

  return (
    <Component
      className={buttonClass.trim()}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      style={style}
      {...props}
    >
      {children}
    </Component>
  );
};

Button.propTypes = {
  variant: PropTypes.oneOf([
    'primary', 'secondary', 'success', 'warning', 'error', 'info', 'neutral',
    'outline', 'outline-secondary', 'outline-success', 'outline-warning', 'outline-error', 'outline-info', 'outline-neutral',
    'text', 'text-secondary', 'text-success', 'text-warning', 'text-error', 'text-info', 'text-neutral'
  ]),
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  fullWidth: PropTypes.bool,
  as: PropTypes.elementType,
  disabled: PropTypes.bool,
  hoverEffect: PropTypes.oneOf(['standard', 'shine']),
  style: PropTypes.object,
  onClick: PropTypes.func,
  children: PropTypes.node.isRequired,
};

export default Button;
