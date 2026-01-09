import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { NavLink, useLocation } from "react-router-dom";
import {
    FaTachometerAlt,
    FaUsers,
    FaCode,
    FaBars,
    FaTrophy,
    FaUserCircle,
    FaInfoCircle,
} from "react-icons/fa";
import { IoIosCloseCircle } from "react-icons/io";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import { FaChartLine, FaBullhorn } from "react-icons/fa";
import Cookies from "js-cookie";
import styles from "./SideBar.module.scss";

const Sidebar = () => {
    // Initialize state from cookies
    const [isOpen, setIsOpen] = useState(() => {
        const savedIsOpen = Cookies.get("sidebarIsOpen");
        return savedIsOpen !== undefined ? JSON.parse(savedIsOpen) : true;
    });
    const [dropdowns, setDropdowns] = useState(() => {
        const savedDropdowns = Cookies.get("sidebarDropdowns");
        return savedDropdowns ? JSON.parse(savedDropdowns) : {};
    });

    const location = useLocation();
    const appVersion = "v1.0.0"; // App version

    // Save state to cookies
    useEffect(() => {
        Cookies.set("sidebarIsOpen", JSON.stringify(isOpen), { expires: 7 });
    }, [isOpen]);

    useEffect(() => {
        Cookies.set("sidebarDropdowns", JSON.stringify(dropdowns), {
            expires: 7,
        });
    }, [dropdowns]);

    const toggleSidebar = () => {
        setIsOpen((prev) => !prev);
        setDropdowns({});
    };

    const toggleDropdown = (key) => {
        if (isOpen) {
            setDropdowns((prev) => ({ ...prev, [key]: !prev[key] }));
        } else {
            setIsOpen(true);
            setDropdowns({ [key]: true });
        }
    };

    const { userRole } = useAuth();

    const adminItems = [
        { label: "Dashboard", path: "/dashboard", icon: <FaTachometerAlt /> },
        { label: "Faculty Management", path: "/staff", icon: <FaUsers /> },
        { label: "Student Management", path: "/users", icon: <FaUsers /> },
        { label: "Problem Bank", path: "/problems", icon: <FaCode /> },
        { label: "Rank Management", path: "/ranks", icon: <FaTrophy /> },
        { label: "Audit Logs", path: "/audit-logs", icon: <IoIosCloseCircle /> },
    ];

    const sidebarItems = adminItems;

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
                {sidebarItems.map((item, index) => {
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

export default Sidebar;
