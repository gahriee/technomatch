import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUserCircle, FaAngleDown, FaAngleUp, FaCog, FaSignOutAlt, FaSun, FaMoon, FaBars } from 'react-icons/fa';
import styles from './StudentTopBar.module.scss';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { useTheme } from '../contexts/ThemeContext';
import Spinner from './common/Spinner';
// --- ADDED IMPORT ---
// (Please adjust the path if your file structure is different)
import { getStorageUrl } from '../config/api'; 

const StudentTopBar = () => {
  const navigate = useNavigate();
  const { username, userRole, logout } = useAuth();
  const { profileData, isLoadingProfile } = useProfile();
  const { theme, toggleTheme } = useTheme();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isAvatarLoaded, setIsAvatarLoaded] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const userDropdownRef = useRef(null);
  const userButtonRef = useRef(null);
  const mobileMenuRef = useRef(null);

  const topbarUsername = profileData?.username || username || '';
  const topbarRole = profileData?.role || userRole || '';
  const rawAvatarPath = profileData?.avatar || null;
  
  
  const topbarAvatar = rawAvatarPath
    ? (rawAvatarPath.startsWith('http://') || rawAvatarPath.startsWith('https://')
      ? rawAvatarPath
      : getStorageUrl(rawAvatarPath)) 
    : null; 

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
      if (window.innerWidth > 768) {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isDropdownOpen && userDropdownRef.current && userButtonRef.current &&
          !userDropdownRef.current.contains(event.target) && !userButtonRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      
      if (isMobileMenuOpen && mobileMenuRef.current &&
          !mobileMenuRef.current.contains(event.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen, isMobileMenuOpen]);

  const handleNavClick = (path) => {
    navigate(path);
    setIsMobileMenuOpen(false);
  };

  return (
    <header className={styles.topbar}>
      <div className={styles.leftSection}>
        <div className={styles.logoWrapper} onClick={() => navigate('/')}> 
          <span className={styles.logoText}>Techno</span>
          <span className={styles.logoAccent}>Match</span>
        </div>
        
        <nav className={styles.nav}>
          <ul>
            <li className={styles.navItem} onClick={() => handleNavClick('/dashboard')}>Dashboard</li>
            <li className={styles.navItem} onClick={() => handleNavClick('/progressive')}>Progressive</li>
            <li className={styles.navItem} onClick={() => handleNavClick('/competitions')}>Competition</li>
            <li className={styles.navItem} onClick={() => handleNavClick('/leaderboard')}>Leaderboard</li>
          </ul>
        </nav>
        
        <button 
          className={styles.mobileMenuToggle}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Toggle mobile menu"
        >
          <FaBars />
        </button>
      </div>

      <div className={styles.rightSection}>
        <div className={styles.iconSection}>
          <div className={styles.iconContainer} onClick={toggleTheme}>
            {theme === "light" ? (
              <div className={styles.iconWrapper}>
                <FaMoon className={styles.icon} />
              </div>
            ) : (
              <div className={styles.iconWrapper}>
                <FaSun className={styles.icon} />
              </div>
            )}
          </div>
        </div>

        <div className={styles.userBox}>
          <div className={styles.userInfo} onClick={() => setIsDropdownOpen((v) => !v)} ref={userButtonRef}>
            <div className={styles.avatarContainer}>
              {topbarAvatar ? (
                <>
                  {!isAvatarLoaded && <Spinner size="sm" />}
                  <img
                    src={topbarAvatar}
                    alt="User avatar"
                    className={styles.avatarImg}
                    style={!isAvatarLoaded ? { display: 'none' } : undefined}
                    onLoad={() => setIsAvatarLoaded(true)}
                    onError={() => {
                      setIsAvatarLoaded(true);
                    }}
                  />
                </>
              ) : (
                isLoadingProfile ? <Spinner size="sm" /> : <FaUserCircle className={styles.avatar} />
              )}
            </div>
            <div className={styles.nameWrapper}>
              <span className={styles.name}>{topbarUsername || username || ''}</span>
              <span className={styles.role}>{topbarRole || userRole || 'Guest'}</span>
            </div>
            {isDropdownOpen ? <FaAngleUp className={styles.arrow} /> : <FaAngleDown className={styles.arrow} />}
          </div>
          {isDropdownOpen && (
            <div className={styles.dropdown} ref={userDropdownRef}>
              <ul>
                <li><FaCog className={styles.dropdownIcon} />Settings</li>
                <li className={styles.logoutItem} onClick={logout}><FaSignOutAlt className={styles.dropdownIcon} />Logout</li>
              </ul>
            </div>
          )}
        </div>
      </div>
      
      {isMobileMenuOpen && (
        <div className={styles.mobileNav} ref={mobileMenuRef}>
          <ul>
            <li className={styles.navItem} onClick={() => handleNavClick('/dashboard')}>Dashboard</li>
            <li className={styles.navItem} onClick={() => handleNavClick('/progressive')}>Progressive</li>
            <li className={styles.navItem} onClick={() => handleNavClick('/competitions')}>Competition</li>
            <li className={styles.navItem} onClick={() => handleNavClick('/leaderboard')}>Leaderboard</li>
          </ul>
        </div>
      )}
    </header>
  );
};

export default StudentTopBar;