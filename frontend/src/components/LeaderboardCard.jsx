import React from 'react';
import styles from './LeaderboardCard.module.scss';
import PropTypes from 'prop-types';
import { FaMedal, FaTrophy, FaAward, FaUserCircle } from 'react-icons/fa';

const LeaderboardCard = ({ rank, player, points, winRate, matchesPlayed, avatar, rankTitle, rankColor }) => {
  const getAvatarColor = (name) => {
    const colors = [
      '#e53e3e', '#dd6b20', '#38a169', '#3182ce', '#805ad5', 
      '#d53f8c', '#718096', '#2c5282', '#285e61', '#744210'
    ];
    const charCode = (name?.charCodeAt(0) || 0) % colors.length;
    return colors[charCode];
  };

  const getInitials = (name) => {
    return name ? name.charAt(0).toUpperCase() : '?';
  };

  const isTopThree = rank === 1 || rank === 2 || rank === 3;

  const getMedalIcon = () => {
    if (rank === 1) return <FaTrophy className={styles.medalIcon} />;
    if (rank === 2) return <FaMedal className={styles.medalIcon} />;
    if (rank === 3) return <FaAward className={styles.medalIcon} />;
    return null;
  };

  // --- FIX: Truncate long player names/usernames ---
  const MAX_LENGTH = 15;
  const shortPlayerName = player && player.length > MAX_LENGTH 
    ? `${player.substring(0, MAX_LENGTH)}...` 
    : player;
  // --- END FIX ---

  const avatarColor = getAvatarColor(player);

  return (
    <div className={`${styles.leaderboardCard} ${isTopThree ? styles[`top${rank}`] : ''}`}>
      <div className={styles.rank}>
        {isTopThree ? (
          <div className={styles.medalContainer}>{getMedalIcon()}</div>
        ) : (
          <span>{rank}</span>
        )}
      </div>
      <div className={styles.playerInfo}>
        {avatar ? (
          <div>
            <img 
              src={avatar} 
              alt={player} 
              className={styles.avatar}
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'block';
              }}
            />
            <FaUserCircle 
              className={styles.avatarFallback} 
              style={{ display: 'none' }}
            />
          </div>
        ) : (
          <FaUserCircle className={styles.avatarFallback} />
        )}
        <div className={styles.details}>
          <div className={styles.name}>{shortPlayerName}</div> {/* --- USING SHORT NAME --- */}
          {rankTitle && (
            <div className={styles.rankTitle} style={{ color: rankColor || '#6366f1' }}>
              {rankTitle}
            </div>
          )}
        </div>
      </div>
      <div className={styles.stats}>
        <div className={styles.rating}>{points}</div>
        <div className={styles.statRow}>
          <span className={styles.winRate}>{winRate !== null ? `${winRate}% WR` : 'No matches'}</span>
          <span className={styles.matches}>{matchesPlayed || 0} matches</span>
        </div>
      </div>
    </div>
  );
};

LeaderboardCard.propTypes = {
  rank: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  player: PropTypes.string.isRequired,
  points: PropTypes.number.isRequired,
  winRate: PropTypes.number,
  matchesPlayed: PropTypes.number,
  avatar: PropTypes.string,
  rankTitle: PropTypes.string,
  rankColor: PropTypes.string
};

LeaderboardCard.defaultProps = {
  winRate: null,
  matchesPlayed: 0,
  avatar: null,
  rankTitle: null,
  rankColor: null
};

export default LeaderboardCard;