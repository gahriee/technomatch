import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext";
import Button from "./common/Button";
import ThemeToggle from "./common/ThemeToggle";
import styles from "./GuestNavBar.module.scss";

const GuestNavBar = () => {
    const [isSticky, setIsSticky] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [activeSection, setActiveSection] = useState("");
    const [isVisible, setIsVisible] = useState(false);
    const { theme } = useTheme();
    const navigate = useNavigate();
    const location = useLocation();

    // Initial visibility animation
    useEffect(() => {
        const timer = setTimeout(() => {
            setIsVisible(true);
        }, 100);
        return () => clearTimeout(timer);
    }, []);

    // Sticky navbar and scroll detection
    useEffect(() => {
        const handleScroll = () => {
            requestAnimationFrame(() => {
                setIsSticky(window.scrollY > 50);

                // Detect active section based on scroll position
                const exploreSection = document.getElementById("explore");
                const howItWorksSection = document.getElementById("how-it-works");
                const testimonialsSection = document.getElementById("testimonials");
                const leaderboardSection = document.getElementById("leaderboard");
                const faqSection = document.getElementById("faq");
                const scrollY = window.scrollY;

                if (exploreSection && howItWorksSection && testimonialsSection && leaderboardSection && faqSection) {
                    const exploreTop = exploreSection.offsetTop - 100;
                    const howItWorksTop = howItWorksSection.offsetTop - 100;
                    const testimonialsTop = testimonialsSection.offsetTop - 100;
                    const leaderboardTop = leaderboardSection.offsetTop - 100;
                    const faqTop = faqSection.offsetTop - 100;

                    if (scrollY >= faqTop) {
                        setActiveSection("faq");
                    } else if (scrollY >= leaderboardTop) {
                        setActiveSection("leaderboard");
                    } else if (scrollY >= testimonialsTop) {
                        setActiveSection("testimonials");
                    } else if (scrollY >= howItWorksTop) {
                        setActiveSection("how-it-works");
                    } else if (scrollY >= exploreTop) {
                        setActiveSection("explore");
                    } else {
                        setActiveSection("");
                    }
                }
            });
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Update active section based on URL hash
    useEffect(() => {
        if (location.pathname === "/" && location.hash) {
            setActiveSection(location.hash.replace("#", ""));
        }
    }, [location]);

    // Close menu when navigating to a new page
    useEffect(() => {
        setIsMenuOpen(false);
    }, [location.pathname]);

    // Smooth scroll to section
    const handleSectionNavigation = (sectionId) => (e) => {
        e.preventDefault();
        if (location.pathname !== "/") {
            navigate("/", { state: { scrollTo: sectionId } });
        } else {
            const section = document.getElementById(sectionId);
            if (section) {
                section.scrollIntoView({ behavior: "smooth", block: "start" });
                setActiveSection(sectionId);
            }
        }
        setIsMenuOpen(false);
    };

    const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

    return (
        <nav
            className={`
                ${styles.navbar} 
                ${isSticky ? styles["navbar-sticky"] : ""} 
                ${isVisible ? styles.visible : ""}
            `}
        >
            <div className={styles.container}>
                <div className={styles["navbar-brand"]}>
                    <Link
                        to="/"
                        className={styles["navbar-logo"]}
                        aria-label="TechnoMatch Home"
                    >
                        <div className={`${styles.logoWrapper} ${isVisible ? styles.logoVisible : ""}`}>
                            <span className={styles.logoText}>Techno</span>
                            <span className={`${styles.logoAccent} ${isVisible ? styles.accentVisible : ""}`}>
                                Match
                            </span>
                        </div>
                    </Link>
                </div>

                <button
                    className={styles["navbar-toggle"]}
                    onClick={toggleMenu}
                    aria-label="Toggle navigation menu"
                    aria-expanded={isMenuOpen}
                >
                    <div className={styles.hamburger}>
                        <span className={`${styles.bar} ${isMenuOpen ? styles.active : ''}`}></span>
                        <span className={`${styles.bar} ${isMenuOpen ? styles.active : ''}`}></span>
                        <span className={`${styles.bar} ${isMenuOpen ? styles.active : ''}`}></span>
                    </div>
                </button>

                {/* Mobile Menu */}
                <div
                    className={`
                        ${styles["navbar-menu"]} 
                        ${styles["navbar-menu-mobile"]} 
                        ${isMenuOpen ? styles.menuOpen : styles.menuClosed}
                    `}
                >
                    <ul className={styles["navbar-links"]}>
                        <li className={`${styles["navbar-item"]} ${styles.menuItem}`} style={{ animationDelay: '0.1s' }}>
                            <a
                                href="#explore"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "explore" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("explore")}
                                data-text="Explore"
                            >
                                Explore
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.menuItem}`} style={{ animationDelay: '0.2s' }}>
                            <a
                                href="#how-it-works"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "how-it-works" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("how-it-works")}
                                data-text="How It Works"
                            >
                                How It Works
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.menuItem}`} style={{ animationDelay: '0.3s' }}>
                            <a
                                href="#testimonials"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "testimonials" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("testimonials")}
                                data-text="Testimonials"
                            >
                                Testimonials
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.menuItem}`} style={{ animationDelay: '0.4s' }}>
                            <a
                                href="#leaderboard"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "leaderboard" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("leaderboard")}
                                data-text="Leaderboard"
                            >
                                Leaderboard
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.menuItem}`} style={{ animationDelay: '0.5s' }}>
                            <a
                                href="#faq"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "faq" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("faq")}
                                data-text="FAQ"
                            >
                                FAQ
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.menuItem}`} style={{ animationDelay: '0.6s' }}>
                            <div className={styles.themeToggleWrapper}>
                                <ThemeToggle />
                            </div>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.menuItem}`} style={{ animationDelay: '0.7s' }}>
                            <Button
                                as={Link}
                                to="/login"
                                variant="primary"
                                hoverEffect="shine"
                                className={styles.navButton} // Use SCSS class for responsive styling
                            >
                                Sign In
                            </Button>
                        </li>
                    </ul>
                </div>

                {/* Desktop Menu */}
                <div className={`${styles["navbar-menu"]} ${styles["navbar-menu-desktop"]}`}>
                    <ul className={styles["navbar-links"]}>
                        <li className={`${styles["navbar-item"]} ${styles.animateIn}`} style={{ animationDelay: '0.1s' }}>
                            <a
                                href="#explore"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "explore" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("explore")}
                                data-text="Explore"
                            >
                                Explore
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.animateIn}`} style={{ animationDelay: '0.2s' }}>
                            <a
                                href="#how-it-works"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "how-it-works" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("how-it-works")}
                                data-text="How It Works"
                            >
                                How It Works
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.animateIn}`} style={{ animationDelay: '0.3s' }}>
                            <a
                                href="#testimonials"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "testimonials" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("testimonials")}
                                data-text="Testimonials"
                            >
                                Testimonials
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.animateIn}`} style={{ animationDelay: '0.4s' }}>
                            <a
                                href="#leaderboard"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "leaderboard" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("leaderboard")}
                                data-text="Leaderboard"
                            >
                                Leaderboard
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.animateIn}`} style={{ animationDelay: '0.5s' }}>
                            <a
                                href="#faq"
                                className={`${styles["navbar-link"]} ${
                                    activeSection === "faq" ? styles["navbar-link-active"] : ""
                                }`}
                                onClick={handleSectionNavigation("faq")}
                                data-text="FAQ"
                            >
                                FAQ
                            </a>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.animateIn}`} style={{ animationDelay: '0.6s' }}>
                            <div className={styles.themeToggleWrapper}>
                                <ThemeToggle />
                            </div>
                        </li>
                        <li className={`${styles["navbar-item"]} ${styles.animateIn}`} style={{ animationDelay: '0.7s' }}>
                            <Button
                                as={Link}
                                to="/login"
                                variant="primary"
                                hoverEffect="shine"
                                style={{
                                    padding: "0.75rem 1.2rem",
                                    borderRadius: "8px", 
                                    fontSize: "0.95rem",
                                    whiteSpace: "nowrap",
                                    minWidth: "100px",
                                    textTransform: "uppercase",
                                }} // Use SCSS class for responsive styling
                            >
                                Sign In
                            </Button>
                        </li>
                    </ul>
                </div>
            </div>
        </nav>
    );
};

export default GuestNavBar;