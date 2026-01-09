import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import styles from './Home.module.scss';
import Button from '../components/common/Button';

// Import New Sections
import HeroSection from '../components/home/HeroSection';
import GameModesSection from '../components/home/GameModesSection';
import HowItWorksSection from '../components/home/HowItWorksSection';
import TestimonialsSection from '../components/home/TestimonialsSection';
import LeaderboardSection from '../components/home/LeaderboardSection';
import FAQSection from '../components/home/FAQSection';

// Icons for Footer
import { FaGithub, FaTwitter, FaLinkedin, FaDiscord } from 'react-icons/fa';

// Footer Component (Internal to Home)
const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles['footer-container']}>
        <div className={styles['footer-about']}>
          <h3 className={styles['footer-logo']}>Techno<span>Match</span></h3>
          <p>
            TechnoMatch is a modern coding platform designed to help developers improve their skills through competitive challenges, engaging contests, and progressive learning paths.
          </p>
          <div className={styles['footer-social']}>
            <a href="#" aria-label="GitHub"><FaGithub /></a>
            <a href="#" aria-label="Twitter"><FaTwitter /></a>
            <a href="#" aria-label="LinkedIn"><FaLinkedin /></a>
            <a href="#" aria-label="Discord"><FaDiscord /></a>
          </div>
        </div>
        
        <div className={styles['footer-nav']}>
          <h4 className={styles['footer-title']}>Navigation</h4>
          <ul className={styles['footer-links']}>
            <li><Link to="/">Home</Link></li>
            <li><a href="#features">Features</a></li>
            <li><a href="#how-it-works">How It Works</a></li>
            <li><a href="#events">Events</a></li>
            <li><a href="#faq">FAQ</a></li>
          </ul>
        </div>
        
        <div className={styles['footer-resources']}>
          <h4 className={styles['footer-title']}>Resources</h4>
          <ul className={styles['footer-links']}>
            <li><Link to="/tutorials">Tutorials</Link></li>
            <li><Link to="/documentation">Documentation</Link></li>
            <li><Link to="/blog">Blog</Link></li>
            <li><Link to="/faq">FAQ</Link></li>
          </ul>
        </div>
        
        <div className={styles['footer-legal']}>
          <h4 className={styles['footer-title']}>Legal</h4>
          <ul className={styles['footer-links']}>
            <li><Link to="/terms">Terms of Service</Link></li>
            <li><Link to="/privacy">Privacy Policy</Link></li>
            <li><Link to="/cookies">Cookie Policy</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
          </ul>
        </div>
      </div>
      
      <div className={styles['footer-bottom']}>
        <p>&copy; 2025 TechnoMatch. All rights reserved. </p>
      </div>
    </footer>
  );
};

const Home = () => {
  // Animation state for Hero, GameModes, HowItWorks 
  // (Testimonials, Leaderboard, and FAQ now manage their own animations internally)
  const [animatedElements, setAnimatedElements] = useState({
    title1: false,
    title2: false,
    description: false,
    button: false,
    features: false,
    howItWorks: false,
    cta: false
  });
  
  const featuresRef = useRef(null);
  const howItWorksRef = useRef(null);
  const ctaRef = useRef(null);
  
  useEffect(() => {
    const timers = [];
    timers.push(setTimeout(() => setAnimatedElements(prev => ({ ...prev, title1: true })), 100));
    timers.push(setTimeout(() => setAnimatedElements(prev => ({ ...prev, title2: true })), 400));
    timers.push(setTimeout(() => setAnimatedElements(prev => ({ ...prev, description: true })), 700));
    timers.push(setTimeout(() => setAnimatedElements(prev => ({ ...prev, button: true })), 1000));
    
    const observerOptions = { threshold: 0.2 };
    
    const featuresObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setAnimatedElements(prev => ({ ...prev, features: true }));
        featuresObserver.unobserve(entry.target);
      }
    }, observerOptions);
    
    const howItWorksObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setAnimatedElements(prev => ({ ...prev, howItWorks: true }));
        howItWorksObserver.unobserve(entry.target);
      }
    }, observerOptions);
    
    const ctaObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setAnimatedElements(prev => ({ ...prev, cta: true }));
        ctaObserver.unobserve(entry.target);
      }
    }, observerOptions);
    
    if (featuresRef.current) featuresObserver.observe(featuresRef.current);
    if (howItWorksRef.current) howItWorksObserver.observe(howItWorksRef.current);
    if (ctaRef.current) ctaObserver.observe(ctaRef.current);
    
    return () => {
      timers.forEach(timer => clearTimeout(timer));
      if (featuresRef.current) featuresObserver.unobserve(featuresRef.current);
      if (howItWorksRef.current) howItWorksObserver.unobserve(howItWorksRef.current);
      if (ctaRef.current) ctaObserver.unobserve(ctaRef.current);
    };
  }, []);

  return (
    <div className={styles.home}>
      {/* Hero Section */}
      <HeroSection animatedElements={animatedElements} />

      {/* Features Section */}
      <GameModesSection animatedElements={animatedElements} sectionRef={featuresRef} />

      {/* How It Works Section */}
      <HowItWorksSection animatedElements={animatedElements} sectionRef={howItWorksRef} />

      {/* Testimonials Section - Self Contained */}
      <TestimonialsSection />

      {/* Leaderboard Section - Self Contained */}
      <LeaderboardSection />

      {/* FAQ Section - Self Contained */}
      <FAQSection />

      {/* Call to Action Section (Still in Home for now) */}
      <section id="cta" className={styles.cta} ref={ctaRef}>
        <div className={styles.ctaContent}>
          <h2 className={`${animatedElements.cta ? styles.animateIn : ''}`}>
            Ready to Start Your <span>Coding Journey</span>?
          </h2>
          <p className={`${animatedElements.cta ? styles.fadeIn : ''}`}>
            Join thousands of developers who are already improving their skills and building their reputation on TechnoMatch.
          </p>
          <div className={`${styles.ctaButtons} ${animatedElements.cta ? styles.scaleIn : ''}`}>
            <Button 
              as={Link} 
              to="/register" 
              variant="primary" 
              size="lg" 
              hoverEffect="shine"
              style={{ padding: "1.2rem 2.5rem", borderRadius: "50px", fontWeight: "700", fontSize: "1.1rem", boxShadow: "0 10px 30px rgba(229, 62, 62, 0.4)" }}
            >
              Sign Up Now
            </Button>
            <Button 
              as={Link} 
              to="/demo" 
              variant="outline" 
              size="lg"
              style={{ padding: "1.2rem 2.5rem", borderRadius: "50px", fontWeight: "700", fontSize: "1.1rem", border: "2px solid rgba(255, 255, 255, 0.7)", color: "#fff", background: "transparent" }}
            >
              Watch Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Home;