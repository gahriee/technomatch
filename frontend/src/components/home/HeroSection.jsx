import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Button from '../common/Button'; 
import styles from './HeroSection.module.scss'; // Import local styles

const Particles = () => {
  const [particles, setParticles] = useState([]);
  
  useEffect(() => {
    const createParticles = () => {
      const particlesArray = [];
      for (let i = 0; i < 60; i++) {
        particlesArray.push({
          id: i,
          x: Math.random() * 100,
          y: Math.random() * 100,
          size: Math.random() * 12 + 1,
          opacity: Math.random() * 0.5 + 0.1,
          duration: Math.random() * 20 + 10,
          delay: Math.random() * 5
        });
      }
      setParticles(particlesArray);
    };
    
    createParticles();
  }, []);
  
  return (
    <div className={styles.particles}>
      {particles.map(particle => (
        <div
          key={particle.id}
          className={styles.particle}
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            opacity: particle.opacity,
            animationDuration: `${particle.duration}s`,
            animationDelay: `${particle.delay}s`
          }}
        />
      ))}
    </div>
  );
};

// REMOVED 'styles' from props below to avoid conflict with import
const HeroSection = ({ animatedElements }) => {
  return (
    <section className={styles.hero}>
      <Particles />
      <div className={styles['hero-content']}>
        <h1 className={`${styles.heroTitle} ${animatedElements.title1 ? styles.animateIn : ''}`}>
          Train like a Warrior.
        </h1>
        <h1 className={`${styles.heroTitle} ${animatedElements.title2 ? styles.animateIn : ''}`}>
          Compete like a <span>Champion.</span>
        </h1>
        <p className={`${styles.heroDescription} ${animatedElements.description ? styles.animateIn : ''}`}>
          Improve your skills, climb the ranks, and challenge the best coders from around the world!
        </p>
        <div className={`${styles.heroButtonGroup} ${animatedElements.button ? styles.animateIn : ''}`}>
          <Button 
            as={Link} 
            to="/login" 
            variant="primary"
            style={{
              padding: "1.2rem 2.5rem",
              borderRadius: "50px",
              fontWeight: "700",
              fontSize: "1.1rem",
              textTransform: "uppercase",
              letterSpacing: "1px",
              boxShadow: "0 10px 30px rgba(229, 62, 62, 0.4)"
            }}
            hoverEffect="shine"
          >
            Start Playing!
          </Button>
          <Button 
            as={Link} 
            to="/learn" 
            variant="outline"
            style={{
              padding: "1.2rem 2.5rem",
              borderRadius: "50px",
              fontWeight: "700",
              fontSize: "1.1rem",
              background: "transparent",
              border: "2px solid rgba(255, 255, 255, 0.7)",
              color: "#fff",
              textTransform: "uppercase",
              letterSpacing: "1px"
            }}
          >
            Learn More
          </Button>
        </div>
      </div>
      <div className={styles.scrollIndicator}>
        <span></span>
        <p>Scroll to explore</p>
      </div>
    </section>
  );
};

export default HeroSection;