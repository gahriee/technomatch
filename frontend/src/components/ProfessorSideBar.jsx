import { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
    FaTachometerAlt,
    FaUsers,
    FaCode,
    FaBars,
    FaTrophy,
    FaInfoCircle,
} from "react-icons/fa";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import Cookies from "js-cookie";
import styles from "./ProfessorSideBar.module.scss";

const ProfessorSidebar = ({ isOpen, toggleSidebar }) => {
    const [dropdowns, setDropdowns] = useState(() => {
        const savedDropdowns = Cookies.get("professorSidebarDropdowns");
        return savedDropdowns ? JSON.parse(savedDropdowns) : {};
    });

    const location = useLocation();
    const appVersion = "v1.0.0";

    useEffect(() => {
        Cookies.set("professorSidebarDropdowns", JSON.stringify(dropdowns), {
            expires: 7,
        });
    }, [dropdowns]);

    const toggleDropdown = (key) => {
        if (isOpen) {
            setDropdowns((prev) => ({ ...prev, [key]: !prev[key] }));
        } else {
            toggleSidebar();
            setDropdowns({ [key]: true });
        }
    };

    const professorItems = [
        { label: "Dashboard", path: "/dashboard", icon: <FaTachometerAlt /> },
        { label: "Student Management", path: "/users", icon: <FaUsers /> },
        { label: "Problem Bank", path: "/problems", icon: <FaCode /> },
        { label: "Competition", path: "/competitions", icon: <FaTrophy /> },
        { label: "Leaderboard", path: "/leaderboard", icon: <FaTrophy /> },
    ];

    const isSubMenuActive = (subItems) => {
        return subItems.some((subItem) => location.pathname === subItem.path);
    };

    return (
        <nav
            className={`${styles.sidebar} ${
                !isOpen ? styles.close : styles.open
            }`}
        >
            <ul className={styles.sidebarList}>
                <li className={styles.toggleItem}>
                    <button
                        onClick={toggleSidebar}
                        className={styles.toggleBtn}
                    >
                        <FaBars />
                    </button>
                </li>
                {professorItems.map((item, index) => {
                    const isActive =
                        location.pathname === item.path ||
                        (item.subItems && isSubMenuActive(item.subItems));

                    return (
                        <li key={index} className={styles.sidebarItem}>
                            {item.subItems ? (
                                <>
                                    <button
                                        className={`${styles.dropdownBtn} ${
                                            dropdowns[item.label]
                                                ? styles.rotate
                                                : ""
                                        } ${isActive ? styles.active : ""}`}
                                        onClick={() =>
                                            toggleDropdown(item.label)
                                        }
                                    >
                                        <span className={styles.icon}>
                                            {item.icon}
                                        </span>
                                        <span className={styles.label}>
                                            {item.label}
                                        </span>
                                        <span className={styles.arrow}>
                                            {dropdowns[item.label] ? (
                                                <IoIosArrowDown />
                                            ) : (
                                                <IoIosArrowUp />
                                            )}
                                        </span>
                                    </button>
                                    <ul
                                        className={`${styles.subMenu} ${
                                            dropdowns[item.label] && isOpen
                                                ? styles.show
                                                : ""
                                        }`}
                                    >
                                        {item.subItems && item.subItems.map(
                                            (subItem, subIndex) => (
                                                <li key={subIndex}>
                                                    <NavLink
                                                        to={subItem.path}
                                                        end
                                                        className={({
                                                            isActive,
                                                        }) =>
                                                            `${
                                                                styles.subMenuLink
                                                            } ${
                                                                isActive
                                                                    ? styles.active
                                                                    : ""
                                                            }`
                                                        }
                                                    >
                                                        {subItem.label}
                                                    </NavLink>
                                                </li>
                                            )
                                        )}
                                    </ul>
                                </>
                            ) : (
                                <NavLink
                                    to={item.path}
                                    end
                                    className={({ isActive }) =>
                                        `${styles.sidebarLink} ${
                                            isActive ? styles.active : ""
                                        } ${item.disabled ? styles.disabled : ""}`
                                    }
                                    onClick={item.disabled ? (e) => e.preventDefault() : undefined}
                                >
                                    <span className={styles.icon}>
                                        {item.icon}
                                    </span>
                                    <span className={styles.label}>
                                        {item.label}
                                        {item.status && (
                                            <span className={`${styles.statusBadge} ${
                                                item.status === "In Progress" ? styles.inProgress : styles.comingSoon
                                            }`}>
                                                {item.status}
                                            </span>
                                        )}
                                    </span>
                                </NavLink>
                            )}
                        </li>
                    );
                })}
            </ul>
            
            <div className={styles.versionContainer}>
                <div className={styles.version}>
                    <FaInfoCircle className={styles.versionIcon} />
                    <span className={styles.versionText}>{appVersion}</span>
                </div>
            </div>
        </nav>
    );
};

export default ProfessorSidebar;