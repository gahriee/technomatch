import React, { useState, useEffect, useCallback } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/ProfessorSideBar";
import styles from "./ProfessorLayout.module.scss";
import Topbar from "../components/AdminTopBar"; 
import Notification from "../components/common/Notification";

export const useNotifications = () => {
    const [notifications, setNotifications] = useState([]);

    const addNotification = useCallback((type, message, duration = 5000) => {
        const id = Date.now() + Math.random();
        setNotifications((prev) => [
            ...prev,
            { id, type, message, createdAt: Date.now(), duration },
        ]);
    }, []);

    const clearNotifications = useCallback(() => {
        setNotifications([]);
    }, []);

    return { notifications, addNotification, clearNotifications, setNotifications };
};

const ProfessorLayout = () => {
    const { notifications, addNotification, clearNotifications, setNotifications } = useNotifications();
    const [isOpen, setIsOpen] = useState(true);

    const toggleSidebar = () => {
        setIsOpen((prev) => !prev);
    };

    useEffect(() => {
        if (notifications.length > 0) {
            const timer = setTimeout(() => {
                const now = Date.now();
                setNotifications(prev => {
                    const filtered = prev.filter(n => (n.createdAt + n.duration) > now);
                    return filtered.length !== prev.length ? filtered : prev;
                });
            }, 100);

            return () => clearTimeout(timer);
        }
    }, [notifications, setNotifications]);

    return (
        <div className={styles.professorLayout}>
            <div className={styles.layoutContainer}>
                <Sidebar isOpen={isOpen} toggleSidebar={toggleSidebar} />
                <main className={styles.mainContent}>
                    <Topbar />
                    <Outlet context={{ addNotification, clearNotifications }} />
                </main>
            </div>
            
            <div className={styles.notificationContainer}> 
                {notifications.map((notification, index) => (
                    <Notification
                        key={notification.id}
                        id={notification.id}
                        type={notification.type}
                        message={notification.message}
                        onClose={() =>
                            setNotifications((prev) =>
                                prev.filter((n) => n.id !== notification.id)
                            )
                        }
                        index={index}
                        position="top-right"
                        duration={notification.duration} 
                    />
                ))}
            </div>
        </div>
    );
};

export default ProfessorLayout;