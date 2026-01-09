import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { FaSync } from 'react-icons/fa';
import Button from '../common/Button'; 
import styles from './LeaderboardSection.module.scss';

const TopLeaderboardItem = ({ rank, username, points, avatar, index }) => {
  const [isVisible, setIsVisible] = useState(false);
  const itemRef = useRef(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); observer.unobserve(entry.target); }
    }, { threshold: 0.3 });
    if (itemRef.current) observer.observe(itemRef.current);
    return () => { if (itemRef.current) observer.unobserve(itemRef.current); };
  }, []);

  const positionClass = rank === 1 ? styles.firstPlace : 
                       rank === 2 ? styles.secondPlace : 
                       rank === 3 ? styles.thirdPlace : '';

  return (
    <div 
      ref={itemRef}
      className={`${styles.topLeaderboardItem} ${positionClass} ${isVisible ? styles.visible : ''}`}
      style={{ '--delay': `${index * 0.2}s` }}
    >
      <div className={styles.crown}>{rank === 1 && <span>👑</span>}</div>
      <div className={styles.avatarWrapper}>
        <div className={styles.avatarContainer}>
          <div className={styles.topAvatar} style={avatar ? { backgroundImage: `url(${avatar})` } : {}}>
            {!avatar && username.charAt(0).toUpperCase()}
          </div>
          <div className={styles.topRankNumber}>{rank}</div>
        </div>
      </div>
      <div className={styles.topRank}>Technocrat</div>
      <div className={styles.topUsername}>{username}</div>
      <div className={styles.topPoints}>{points} points</div>
    </div>
  );
};

const LeaderboardItem = ({ rank, username, points, avatar, isCurrentUser, index }) => {
  const [isVisible, setIsVisible] = useState(false);
  const itemRef = useRef(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); observer.unobserve(entry.target); }
    }, { threshold: 0.3 });
    if (itemRef.current) observer.observe(itemRef.current);
    return () => { if (itemRef.current) observer.unobserve(itemRef.current); };
  }, []);

  return (
    <div 
      ref={itemRef}
      className={`${styles.leaderboardItem} ${isCurrentUser ? styles.currentUser : ''} ${isVisible ? styles.visible : ''}`}
      style={{ '--delay': `${index * 0.1}s` }}
    >
      <div className={styles.rank}><span className={styles.rankNumber}>{rank}</span></div>
      <div className={styles.userInfo}>
        <div className={styles.avatar} style={avatar ? { backgroundImage: `url(${avatar})` } : {}}>
          {!avatar && username.charAt(0).toUpperCase()}
        </div>
        <div className={styles.userDetails}><span className={styles.username}>{username}</span></div>
      </div>
      <div className={styles.userRank}>Technocrat</div>
      <div className={styles.points}>{points}</div>
    </div>
  );
};

const LeaderboardSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState([
    { rank: 1, username: "CodeNinja", points: "2,547", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=CodeNinja&backgroundColor=b6e3f4" },
    { rank: 2, username: "AlgorithmAce", points: "2,345", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Algorithm&backgroundColor=c0aede" },
    { rank: 3, username: "ByteWizard", points: "2,112", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=ByteWizard&backgroundColor=ffda5e" },
    { rank: 4, username: "DevChampion", points: "1,998", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=DevChampion&backgroundColor=ffd5dc" },
    { rank: 5, username: "CodeMaster", points: "1,876", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=CodeMaster&backgroundColor=97e3d5" },
    { rank: 6, username: "CurrentUser", points: "1,654", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=CurrentUser&backgroundColor=e3f49b", isCurrentUser: true },
    { rank: 7, username: "PythonPro", points: "1,589", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=PythonPro&backgroundColor=f4b6c2" }
  ]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); observer.unobserve(entry.target); }
    }, { threshold: 0.2 });
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => { if (sectionRef.current) observer.unobserve(sectionRef.current); };
  }, []);

  const reloadLeaderboard = () => {
    setIsLoadingLeaderboard(true);
    setTimeout(() => {
      const shuffled = [...leaderboardData].sort((a, b) => a.rank - b.rank)
        .map(user => {
          const pointsValue = parseInt(user.points.replace(/,/g, ''));
          const newPoints = pointsValue + Math.floor(Math.random() * 50) - 20;
          return { ...user, points: newPoints.toLocaleString() };
        })
        .sort((a, b) => parseInt(b.points.replace(/,/g, '')) - parseInt(a.points.replace(/,/g, '')))
        .map((user, index) => ({ ...user, rank: index + 1 }));
      setLeaderboardData(shuffled);
      setIsLoadingLeaderboard(false);
    }, 1000);
  };

  return (
    <section id="leaderboard" className={styles.leaderboard} ref={sectionRef}>
      <div className={styles.sectionDecoration}>
        <div className={styles.glowOrb}></div>
      </div>
      <div className={styles.container}>
        <h2 className={`${styles.sectionTitle} ${isVisible ? styles.animateIn : ''}`}>
          Global <span>Leaderboard</span>
        </h2>
        
        <div className={`${styles.leaderboardContainer} ${isVisible ? styles.scaleIn : ''}`}>
          <div className={styles.topThreeContainer}>
            {leaderboardData.slice(0, 3).map((user, index) => (
              <TopLeaderboardItem key={user.username} {...user} index={index} />
            ))}
          </div>
          
          <div className={styles.leaderboardContent}>
            <div className={styles.leaderboardHeader}>
              <div>Rank</div><div>User</div><div>Title</div><div>Points</div>
            </div>
            <div className={styles.leaderboardList}>
              {isLoadingLeaderboard ? (
                <div className={styles.loadingContainer}><div className={styles.spinner}></div><p>Updating...</p></div>
              ) : (
                leaderboardData.slice(3).map((user, index) => (
                  <LeaderboardItem key={user.username} {...user} index={index} />
                ))
              )}
            </div>
            <div className={styles.leaderboardFooter}>
              <button className={styles.reloadButton} onClick={reloadLeaderboard} disabled={isLoadingLeaderboard}>
                <FaSync className={isLoadingLeaderboard ? styles.spinning : ''} />
                {isLoadingLeaderboard ? 'Updating...' : 'Refresh Leaderboard'}
              </button>
              <Button as={Link} to="/leaderboard" variant="primary" size="md" hoverEffect="shine"
                style={{ padding: "0.8rem 1.5rem", borderRadius: "30px", fontSize: "0.9rem" }}>
                View Complete Rankings
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LeaderboardSection;