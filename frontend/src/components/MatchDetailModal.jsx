import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { FaTimes, FaTrophy, FaCode, FaClock, FaExclamationTriangle, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import styles from './MatchDetailModal.module.scss';

const MatchDetailModal = ({ 
  isOpen, 
  onClose, 
  matchData 
}) => {
  const [selectedProblemId, setSelectedProblemId] = useState(null);
  
  // Set the first problem as default selected when modal opens
  useEffect(() => {
    if (isOpen && matchData?.problems?.length > 0) {
      setSelectedProblemId(matchData.problems[0].id);
    }
  }, [isOpen, matchData]);
  
  if (!isOpen || !matchData) return null;

  const {
    lobby_id,
    user_id,
    points_change,
    submission_count,
    total_score,
    total_alt_attempts,
    per_problem_scores,
    per_testcase_scores,
    finished_at,
    opponent,
    result,
    problem_title,
    match_time,
    problems
  } = matchData;

  const resultClass = result ? result.toLowerCase() : 'draw';

  const renderProblemScores = () => {
    if (!problems || problems.length === 0) {
      return <div className={styles.noData}>No problems available</div>;
    }

    return problems.map((problem) => {
      // Get the score for this problem from per_problem_scores
      const score = per_problem_scores?.[problem.id.toString()] || 0;
      const isSelected = selectedProblemId === problem.id;
      
      return (
        <div 
          key={problem.id} 
          className={`${styles.scoreItem} ${styles.clickable} ${isSelected ? styles.selected : ''}`}
          onClick={() => setSelectedProblemId(problem.id)}
        >
          <div className={styles.scoreHeader}>
            <FaCode className={styles.scoreIcon} />
            <span className={styles.scoreLabel}>{problem.title}</span>
          </div>
          <div className={styles.scoreValue}>{score} points</div>
        </div>
      );
    });
  };

  const renderTestCaseScores = () => {
    if (!per_testcase_scores || typeof per_testcase_scores !== 'object') {
      return <div className={styles.noData}>No test case scores available</div>;
    }

    // Get test cases for the selected problem
    let testCaseScores = [];
    
    if (selectedProblemId) {
      // New structure: {"4":[10,0,0],"8":[0,0,0],"9":[0,0,0]}
      testCaseScores = per_testcase_scores[selectedProblemId.toString()] || [];
    } else {
      // If no problem selected, show all test cases (fallback)
      const allTestCases = [];
      Object.entries(per_testcase_scores).forEach(([problemId, scores]) => {
        if (Array.isArray(scores)) {
          scores.forEach((score, index) => {
            allTestCases.push(score); // Just push the score, not an object
          });
        }
      });
      testCaseScores = allTestCases;
    }

    if (testCaseScores.length === 0) {
      return (
        <div className={styles.noData}>
          {selectedProblemId ? 'No test cases available for selected problem' : 'No test case scores available'}
        </div>
      );
    }

    // Handle both array format (new) and object format (old) for backward compatibility
    if (Array.isArray(testCaseScores)) {
      return testCaseScores.map((score, index) => (
        <div key={`${selectedProblemId || 'all'}_${index + 1}`} className={styles.scoreItem}>
          <div className={styles.scoreHeader}>
            <FaCheckCircle className={styles.scoreIcon} />
            <span className={styles.scoreLabel}>Test Case {index + 1}</span>
          </div>
          <div className={styles.scoreValue}>{score} points</div>
        </div>
      ));
    } else {
      // Fallback for old format
      return Object.entries(testCaseScores).map(([testCaseId, score], index) => (
        <div key={testCaseId} className={styles.scoreItem}>
          <div className={styles.scoreHeader}>
            <FaCheckCircle className={styles.scoreIcon} />
            <span className={styles.scoreLabel}>Test Case {index + 1}</span>
          </div>
          <div className={styles.scoreValue}>{score} points</div>
        </div>
      ));
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <div className={`${styles.resultIcon} ${styles[resultClass]}`}>
              {result === 'win' ? (
                <FaCheckCircle />
              ) : result === 'loss' ? (
                <FaTimesCircle />
              ) : (
                <FaTrophy />
              )}
            </div>
            <div className={styles.headerInfo}>
              <h2 className={styles.modalTitle}>Match Details</h2>
              <p className={styles.matchSummary}>vs {opponent} - {result || 'Draw'}</p>
            </div>
          </div>
          <button className={styles.closeButton} onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.landscapeLayout}>
            <div className={styles.leftColumn}>
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Match Overview</h3>
                <div className={styles.overviewGrid}>
                  <div className={styles.overviewItem}>
                    <div className={styles.overviewLabel}>Total Score</div>
                    <div className={styles.overviewValue}>{total_score || 0} points</div>
                  </div>
                  <div className={styles.overviewItem}>
                    <div className={styles.overviewLabel}>Points Change</div>
                    <div className={`${styles.overviewValue} ${points_change >= 0 ? styles.positive : styles.negative}`}>
                      {points_change > 0 ? '+' : ''}{points_change || 0}
                    </div>
                  </div>
                  <div className={styles.overviewItem}>
                    <div className={styles.overviewLabel}>Submissions</div>
                    <div className={styles.overviewValue}>{submission_count || 0}</div>
                  </div>
                  <div className={styles.overviewItem}>
                    <div className={styles.overviewLabel}>Alt+Tab Attempts</div>
                    <div className={`${styles.overviewValue} ${total_alt_attempts > 0 ? styles.warning : ''}`}>
                      {total_alt_attempts || 0}
                      {total_alt_attempts > 0 && <FaExclamationTriangle className={styles.warningIcon} />}
                    </div>
                  </div>
                  <div className={styles.overviewItem}>
                    <div className={styles.overviewLabel}>Match Time</div>
                    <div className={styles.overviewValue}>
                      <FaClock className={styles.timeIcon} />
                      {match_time}
                    </div>
                  </div>
                </div>
              </div>

              {finished_at && (
                <div className={styles.section}>
                  <h3 className={styles.sectionTitle}>Completion Status</h3>
                  <div className={styles.completionStatus}>
                    <FaTrophy className={styles.trophyIcon} />
                    <span>Match completed successfully</span>
                    <div className={styles.completionTime}>
                      Finished at: {new Date(finished_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={styles.rightColumn}>
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Problem Scores</h3>
                <div className={styles.scoresContainer}>
                  {renderProblemScores()}
                </div>
              </div>

               <div className={styles.section}>
                 <h3 className={styles.sectionTitle}>
                   Test Case Scores
                   {selectedProblemId && (
                     <span className={styles.selectedProblemIndicator}>
                       {' '}({problems?.find(p => p.id === selectedProblemId)?.title || 'Selected Problem'})
                     </span>
                   )}
                 </h3>
                 <div className={styles.scoresContainer}>
                   {renderTestCaseScores()}
                 </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

MatchDetailModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  matchData: PropTypes.shape({
    lobby_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    user_id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    points_change: PropTypes.number,
    submission_count: PropTypes.number,
    total_score: PropTypes.number,
    total_alt_attempts: PropTypes.number,
    per_problem_scores: PropTypes.object,
    per_testcase_scores: PropTypes.object,
    finished_at: PropTypes.string,
    opponent: PropTypes.string,
    result: PropTypes.oneOf(['win', 'loss', 'draw']),
    problem_title: PropTypes.string,
    match_time: PropTypes.string,
    problems: PropTypes.arrayOf(PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      title: PropTypes.string,
      difficulty: PropTypes.string,
      testcase_score: PropTypes.number
    }))
  })
};

export default MatchDetailModal;
