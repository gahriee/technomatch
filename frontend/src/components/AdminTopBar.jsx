import { useState, useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useProfile } from "../contexts/ChangeProfileContext";
import { useNavigate } from "react-router-dom";
import {
    FaUserCircle,
    FaAngleDown,
    FaAngleUp,
    FaSun,
    FaMoon,
    FaUser,
    FaSignOutAlt,
    FaCalendarAlt,
    FaClock,
} from "react-icons/fa";
import { useTheme } from "../contexts/ThemeContext";
import Spinner from "./common/Spinner";
import styles from "./AdminTopBar.module.scss";
import { getStorageUrl } from '../config/api'; 

const AdminTopBar = () => {
    const { userRole, username, logout, userId } = useAuth();
    const { profileData, isLoadingProfile } = useProfile();
    const { theme, toggleTheme } = useTheme();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [currentTime, setCurrentTime] = useState("");
    const [currentDate, setCurrentDate] = useState("");
    const [isAvatarLoaded, setIsAvatarLoaded] = useState(false);
    const [avatarError, setAvatarError] = useState(false);
    const navigate = useNavigate();
    const dropdownRef = useRef(null);
    const userButtonRef = useRef(null);

    const topbarUsername = profileData?.username || username || "Guest";
    const topbarRole = profileData?.role || userRole || "Administrator";
    const rawAvatarPath = profileData?.avatar || null; 

    const topbarAvatar = rawAvatarPath
        ? (rawAvatarPath.startsWith('http://') || rawAvatarPath.startsWith('https://')
            ? rawAvatarPath 
            : getStorageUrl(rawAvatarPath)) 
        : null; 

    const user = {
        name: topbarUsername,
        role: topbarRole,
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                isDropdownOpen &&
                dropdownRef.current &&
                userButtonRef.current &&
                !dropdownRef.current.contains(event.target) &&
                !userButtonRef.current.contains(event.target)
            ) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isDropdownOpen]);

    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            const timeFormatter = new Intl.DateTimeFormat("en-US", {
                timeZone: "Asia/Manila",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true,
            });
            
            const dateFormatter = new Intl.DateTimeFormat("en-US", {
                timeZone: "Asia/Manila",
                year: "numeric",
                month: "long",
                day: "numeric",
                weekday: "long",
            });
            
            setCurrentTime(timeFormatter.format(now));
            setCurrentDate(dateFormatter.format(now));
        };

        updateTime(); 
        const timer = setInterval(updateTime, 1000); 

        return () => clearInterval(timer); 
    }, []);

    const toggleDropdown = () => {
        setIsDropdownOpen(!isDropdownOpen);
    };

    const handleProfileClick = () => {
        setIsDropdownOpen(false);


        if (userId) {
            navigate(`/profile/${userId}`);
        }
    };

    const handleLogout = () => {
        logout();
    };

    return (
        <header className={styles.topbar}>
            <div className={styles.leftSection}>
                <div className={styles.dateTimeContainer}>
                    <div className={styles.dateTime}>
                        <div className={styles.date}>
                            <FaCalendarAlt className={styles.calendarIcon} />
                            <span>{currentDate}</span>
                        </div>
                        <div className={styles.time}>
                            <FaClock className={styles.clockIcon} />
                            <span>{currentTime}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className={styles.rightSection}>
                <nav className={styles.nav}>
                    <ul>
                        <li className={styles.iconContainer} onClick={toggleTheme}>
                            {theme === "light" ? (
                                <div className={styles.iconWrapper}>
                                    <FaMoon className={styles.icon} />
                                </div>
                            ) : (
                                <div className={styles.iconWrapper}>
                                    <FaSun className={styles.icon} />
                                </div>
                            )}
                        </li>
                    </ul>
                </nav>

                <div className={styles.user}>
                    <div 
                        className={styles.userInfo} 
                        onClick={toggleDropdown}
                        ref={userButtonRef}
                    >
                        <div className={styles.avatarContainer}>
                            {topbarAvatar && !avatarError ? (
                                <>
                                    {!isAvatarLoaded && <Spinner size="sm" />}
                                    <img
                                        src={topbarAvatar} 
                                        alt="User avatar"
                                        className={styles.avatar}
                                        style={!isAvatarLoaded ? { display: 'none' } : undefined}
                                        onLoad={() => setIsAvatarLoaded(true)}
                                        onError={() => {
                                            setIsAvatarLoaded(true);
                                            setAvatarError(true);
                                        }}
                                    />
                                </>
                            ) : (
                                isLoadingProfile ? <Spinner size="sm" /> : <FaUserCircle className={styles.avatar} />
                            )}
                        </div>
                        <div className={styles.userDetails}>
                            <span className={styles.name}>{user.name}</span>
                            <span className={styles.role}>{user.role}</span>
                        </div>
                        {isDropdownOpen ? (
                            <FaAngleUp className={styles.arrow} />
                        ) : (
                            <FaAngleDown className={styles.arrow} />
                        )}
                    </div>

                    {isDropdownOpen && (
                        <div className={styles.dropdown} ref={dropdownRef}>
                            <ul>
                                <li onClick={handleProfileClick}>
                                    <FaUser className={styles.dropdownIcon} />
                                    Profile
                                </li>
                                <li className={styles.logoutItem} onClick={handleLogout}>
                                    <FaSignOutAlt className={styles.dropdownIcon} />
                                    Logout
                                </li>
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default AdminTopBar;