import React, { memo } from 'react';
import PropTypes from 'prop-types';
import { IoIosStar, IoIosStarOutline, IoIosCheckmarkCircle, IoIosTrophy, IoIosCreate, IoIosTrash } from 'react-icons/io';
import Button from './Button';
import styles from './Tile.module.scss';

/**
 * Tile component for displaying rank information in a card-like format
 * 
 * @param {Object} props - Component props
 * @param {Object} props.rank - Rank object with properties like id, title, description, etc.
 * @param {string} props.title - Tile title
 * @param {string} [props.description] - Tile description
 * @param {React.ElementType} [props.icon] - Icon component to display
 * @param {string} [props.variant='default'] - Tile variant (default, primary, success, warning, error, info)
 * @param {string} [props.color] - Custom accent color
 * @param {Array} [props.stats=[]] - Array of statistics to display
 * @param {string} [props.image] - Image URL to display
 * @param {Array} [props.badges=[]] - Array of badges to display
 * @param {Array} [props.actions=[]] - Array of action buttons
 * @param {boolean} [props.featured=false] - Whether the tile is featured
 * @param {Function} [props.onClick] - Click handler function
 * @param {string} [props.size='md'] - Tile size (sm, md, lg)
 * @param {Object} [props.style] - Custom inline styles
 */
const Tile = ({ 
  rank,
  title,
  description,
  icon,
  variant = 'default',
  color,
  stats = [],
  image,
  badges = [], 
  actions = [],
  featured = false,
  onClick,
  onEdit,
  onDelete,
  showDeleteButton = true,
  size = 'md',
  style = {}
}) => {
  // Render the icon based on type (component or custom object)
  const renderIcon = () => {
    // For rank objects, show default trophy if no icon
    if (typeof rank === 'object' && rank && !icon) {
      return <IoIosTrophy className={styles.icon} style={{ color: rank.color || undefined }} />;
    }
    
    if (!icon) return null;
    
    // If icon is a custom object with element and props
    if (typeof icon === 'object' && icon.element && icon.props) {
      if (icon.element === 'img') {
        return <img {...icon.props} className={`${styles.icon} ${icon.props.className || ''}`} />;
      }
      return React.createElement(icon.element, {
        ...icon.props,
        className: `${styles.icon} ${icon.props.className || ''}`
      });
    }
    
    // Otherwise render as React component
    const Icon = icon;
    return <Icon className={styles.icon} style={{ color: (typeof rank === 'object' && rank?.color) || undefined }} />;
  };

  const tileClasses = [
    styles.tile,
    styles[`variant-${variant}`],
    styles[`size-${size}`],
    featured ? styles.featured : ''
  ].filter(Boolean).join(' ');

  // Log color information for debugging
  if (typeof rank === 'object' && rank) {
    console.log('Tile color debug:', {
      rankId: rank.id,
      rankTitle: rank.title,
      rankColor: rank.color,
      hasColor: !!rank.color,
      colorType: typeof rank.color
    });
  }

  const tileStyle = color ? { '--tile-accent-color': color, ...style } : 
    (typeof rank === 'object' && rank?.color) ? { '--tile-accent-color': rank.color, ...style } : style;

  return (
    <div 
      className={tileClasses}
      style={tileStyle}
    >
      {featured && (
        <span className={styles.featuredBadge}>
          <IoIosStar />
        </span>
      )}

      <div className={styles.header}>
        {rank && <span className={styles.rank}>#{typeof rank === 'object' ? rank.order : rank}</span>}
      </div>

      <div className={styles.iconContainer}>
        {image && (
          <div className={styles.imageContainer}>
            <img src={image} alt={title} className={styles.image} />
          </div>
        )}
        {renderIcon()}
      </div>

      <div className={styles.content}>
        <h3 className={styles.title}>{typeof rank === 'object' ? rank.title : title}</h3>
        {description && <p className={styles.description}>{description}</p>}
        
        {(stats.length > 0 || (typeof rank === 'object' && rank)) && (
          <div className={styles.stats}>
            {stats.length > 0 ? (
              stats.map((stat, index) => (
                <div key={index} className={styles.statItem}>
                  <span className={styles.statValue}>{stat.value}</span>
                  <span className={styles.statLabel}>{stat.label}</span>
                </div>
              ))
            ) : typeof rank === 'object' && rank ? (
              <div className={styles.statItem}>
                <span className={styles.statValue}>{rank.user_count || 0}</span>
                <span className={styles.statLabel}>Users</span>
              </div>
            ) : null}
          </div>
        )}
        
        {(badges.length > 0 || (typeof rank === 'object' && rank)) && (
          <div className={styles.badges}>
            {badges.length > 0 ? (
              badges.map((badge, index) => (
                <span 
                  key={index}
                  className={`${styles.badge} ${badge.type ? styles[badge.type] : ''}`}
                >
                  {badge.icon && (
                    typeof badge.icon === 'function' ? 
                      React.createElement(badge.icon) : 
                      badge.icon
                  )}
                  {badge.label}
                </span>
              ))
            ) : typeof rank === 'object' && rank ? (
              <span 
                className={`${styles.badge} ${rank.is_highest_rank ? styles.success : rank.is_lowest_rank ? styles.warning : styles.info}`}
                style={{
                  '--badge-bg': rank.color || undefined,
                  '--badge-color': '#ffffff',
                  '--badge-border': rank.color || undefined
                }}
              >
                {rank.is_highest_rank ? "Highest Rank" : rank.is_lowest_rank ? "Lowest Rank" : "Middle Rank"}
              </span>
            ) : null}
          </div>
        )}
      </div>

      {(onEdit || onDelete) && (
        <div className={styles.buttonContainer}>
          {onEdit && (
            <Button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              variant="primary"
              hoverEffect="shine"
              size="sm"
              title="Edit Rank"
            >
              <IoIosCreate />
              Edit
            </Button>
          )}
          {onDelete && showDeleteButton && (
            <Button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              variant="outline"
              hoverEffect="standard"
              size="sm"
              title="Delete Rank"
            >
              <IoIosTrash />
              Delete
            </Button>
          )}
        </div>
      )}

      {actions.length > 0 && (
        <div className={styles.actions}>
          {actions.map((action, index) => (
            <button
              key={index}
              onClick={(e) => {
                e.stopPropagation();
                action.onClick();
              }}
              className={styles.actionButton}
              title={action.label}
              disabled={action.disabled}
            >
              {action.icon}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

Tile.propTypes = {
  rank: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  icon: PropTypes.oneOfType([
    PropTypes.elementType,
    PropTypes.shape({
      element: PropTypes.oneOfType([PropTypes.string, PropTypes.elementType]).isRequired,
      props: PropTypes.object
    })
  ]),
  variant: PropTypes.oneOf(['default', 'primary', 'success', 'warning', 'error', 'info']),
  color: PropTypes.string,
  stats: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
      label: PropTypes.string.isRequired
    })
  ),
  image: PropTypes.string,
  badges: PropTypes.arrayOf(
    PropTypes.shape({
      type: PropTypes.string,
      label: PropTypes.string.isRequired,
      icon: PropTypes.oneOfType([PropTypes.elementType, PropTypes.node])
    })
  ),
  actions: PropTypes.arrayOf(
    PropTypes.shape({
      icon: PropTypes.node.isRequired,
      label: PropTypes.string.isRequired,
      onClick: PropTypes.func.isRequired,
      disabled: PropTypes.bool
    })
  ),
  featured: PropTypes.bool,
  onClick: PropTypes.func,
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  showDeleteButton: PropTypes.bool,
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  style: PropTypes.object
};

export default memo(Tile);
