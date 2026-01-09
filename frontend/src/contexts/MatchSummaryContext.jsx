import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaTrophy, FaMedal, FaUser } from 'react-icons/fa';
import Button from '../components/common/Button';
import styles from './MatchSummaryContext.module.scss';

const MatchSummaryContext = createContext();

export const useMatchSummary = () => {
  const context = useContext(MatchSummaryContext);
  if (!context) {
    throw new Error('useMatchSummary must be used within a MatchSummaryProvider');
  }
  return context;
};

export const MatchSummaryProvider = ({ children }) => {
  const navigate = useNavigate();
  
  const [matchData, setMatchData] = useState(() => {
    try {
      const saved = sessionStorage.getItem('pendingMatchSummary');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [isOpen, setIsOpen] = useState(!!matchData);
  const [isNavigating, setIsNavigating] = useState(false);

  const showMatchSummary = useCallback((data) => {
    if (!data) return;
    setMatchData(data);
    setIsOpen(true);
    sessionStorage.setItem('pendingMatchSummary', JSON.stringify(data));
  }, []);

  const hideMatchSummary = useCallback(() => {
    setIsOpen(false);
    setMatchData(null);
    sessionStorage.removeItem('pendingMatchSummary');
  }, []);

  const handleGoToDashboard = useCallback(() => {
    if (isNavigating) return;
    setIsNavigating(true);

    setTimeout(() => {
      navigate('/dashboard');
      hideMatchSummary(); 
      setIsNavigating(false);
    }, 300);
  }, [hideMatchSummary, navigate, isNavigating]);

  const getResultIcon = (result) => {
    switch (result) {
      case 'win': return <FaTrophy style={{ color: 'var(--success-color)' }} />;
      case 'loss': return <FaMedal style={{ color: 'var(--error-color)' }} />;
      case 'draw': return <FaMedal style={{ color: 'var(--info-color)' }} />;
      default: return <FaUser style={{ color: 'var(--neutral-color)' }} />;
    }
  };

  const getResultText = (result) => {
    switch (result) {
      case 'win': return 'Victory!';
      case 'loss': return 'Defeat';
      case 'draw': return 'Draw';
      default: return 'Match Finished';
    }
  };

  const value = {
    showMatchSummary,
    hideMatchSummary,
    isOpen,
    matchData
  };

  return (
    <MatchSummaryContext.Provider value={value}>
      {children}
      
      {isOpen && matchData && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.resultIcon}>
              {getResultIcon(matchData.result)}
            </div>
            <h2 className={styles.title}>
              {getResultText(matchData.result)}
            </h2>

            <p className={styles.subtitle}>
              {matchData.result === 'win' ? 'Congratulations on your victory!' :
               matchData.result === 'loss' ? 'Better luck next time!' :
               'Great match! You both performed well!'}
            </p>
            <div className={styles.matchResults}>
              <h3 className={styles.matchResultsTitle}>Match Results</h3>
              
              <div className={`${styles.playerCard} ${styles[matchData.result === 'win' ? 'winner' : matchData.result === 'loss' ? 'loser' : 'draw']}`}>
                <div className={styles.playerInfo}>
                  <div className={`${styles.playerAvatar} ${styles[matchData.result === 'win' ? 'win' : matchData.result === 'loss' ? 'loss' : 'draw']}`}>
                    {matchData.playerName?.charAt(0)?.toUpperCase() || 'Y'}
                  </div>
                  <div className={styles.playerDetails}>
                    <div className={styles.playerName}>
                      {matchData.playerName || 'You'}
                    </div>
                    <div className={styles.playerRank}>
                      {matchData.playerRank || matchData.playerRankTitle || 'Unranked'}
                    </div>
                  </div>
                </div>
                <div className={styles.playerScore}>
                  <div className={styles.scoreValue}>
                    {matchData.playerScore || 0}/30
                  </div>
                  <div className={styles.scoreLabel}>score</div>
                </div>
              </div>

              <div className={`${styles.playerCard} ${styles[matchData.result === 'loss' ? 'winner' : matchData.result === 'win' ? 'loser' : 'draw']}`}>
                <div className={styles.playerInfo}>
                  <div className={`${styles.playerAvatar} ${styles[matchData.result === 'loss' ? 'win' : matchData.result === 'win' ? 'loss' : 'draw']}`}>
                    {matchData.opponentName?.charAt(0)?.toUpperCase() || 'O'}
                  </div>
                  <div className={styles.playerDetails}>
                    <div className={styles.playerName}>
                      {matchData.opponentName || 'Opponent'}
                    </div>
                    <div className={styles.playerRank}>
                      {matchData.opponentRank || matchData.opponentRankTitle || 'Unranked'}
                    </div>
                  </div>
                </div>
                <div className={styles.playerScore}>
                  <div className={styles.scoreValue}>
                    {matchData.opponentScore || 0}/30
                  </div>
                  <div className={styles.scoreLabel}>score</div>
                </div>
              </div>
            </div>

            {matchData.pointsChange !== undefined && (
              <div className={styles.pointsChange}>
                <h3 className={styles.pointsChangeTitle}>Points Change</h3>
                
                <div className={styles.pointsChangeCard}>
                  <span className={`${styles.pointsValue} ${styles[matchData.pointsChange >= 0 ? 'positive' : 'negative']}`}>
                    {matchData.pointsChange >= 0 ? '+' : ''}{matchData.pointsChange}
                  </span>
                  <div className={styles.pointsLabel}>
                    {matchData.pointsChange >= 0 ? 'Points Gained' : 'Points Lost'}
                  </div>
                </div>
              </div>
            )}

            {matchData.additionalInfo && (
              <div className={styles.additionalInfo}>
                <p>{matchData.additionalInfo}</p>
              </div>
            )}

            <div className={styles.buttonContainer}>
              <Button
                variant="primary"
                hoverEffect="shine"
                onClick={handleGoToDashboard}
                disabled={isNavigating}
                style={{ minWidth: '200px' }}
              >
                {isNavigating ? 'Loading Dashboard...' : 'Go to Dashboard'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </MatchSummaryContext.Provider>
  );
};

export default MatchSummaryContext;