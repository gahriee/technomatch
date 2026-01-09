import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { FaUser, FaRoute, FaTrophy, FaChartLine } from 'react-icons/fa';
import Button from '../common/Button'; 
import styles from './HowItWorksSection.module.scss'; // Import local styles

// Removed 'styles' prop
const Step = ({ number, title, description, iconType, index }) => {
  const [isVisible, setIsVisible] = useState(false);
  const stepRef = useRef(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.3 }
    );
    
    if (stepRef.current) {
      observer.observe(stepRef.current);
    }
    
    return () => {
      if (stepRef.current) {
        observer.unobserve(stepRef.current);
      }
    };
  }, []);

  const getIcon = () => {
    switch (iconType) {
      case 'user':
        return <FaUser />;
      case 'route':
        return <FaRoute />;
      case 'trophy':
        return <FaTrophy />;
      case 'chart':
        return <FaChartLine />;
      default:
        return <FaUser />;
    }
  };

  return (
    <div 
      ref={stepRef}
      className={`${styles.step} ${isVisible ? styles.visible : ''}`}
      style={{ '--delay': `${index * 0.2}s` }}
    >
      <div className={styles.stepContent}>
        <div className={styles.stepHeader}>
          <div className={styles.stepNumber}>{number}</div>
          <div className={styles.stepIcon}>{getIcon()}</div>
        </div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  );
};

// Removed 'styles' prop
const HowItWorksSection = ({ animatedElements, sectionRef }) => {
  const howItWorksSteps = [
    {
      number: "01",
      title: "Create Your Account",
      description: "Sign up for free and complete your developer profile with your skills and experience.",
      iconType: 'user'
    },
    {
      number: "02",
      title: "Choose Your Path",
      description: "Select from progressive learning, competitive challenges, or specialized tracks based on your goals.",
      iconType: 'route'
    },
    {
      number: "03",
      title: "Compete & Learn",
      description: "Solve challenges, compete in contests, and learn from detailed feedback and solutions.",
      iconType: 'trophy'
    },
    {
      number: "04",
      title: "Track Progress & Grow",
      description: "Monitor your improvement, earn badges, and climb the ranks as you build your reputation.",
      iconType: 'chart'
    }
  ];

  return (
    <section id="how-it-works" className={styles.howItWorks} ref={sectionRef}>
      <div className={styles.sectionDecoration}>
        <div className={styles.glowOrb}></div>
        <div className={styles.patternOverlay}></div>
      </div>
      
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <h2 className={`${styles.sectionTitle} ${animatedElements.howItWorks ? styles.animateIn : ''}`}>
            How <span>TechnoMatch</span> Works
          </h2>
          <p className={styles.sectionDescription}>
            Our platform is designed to make your coding journey seamless and rewarding.
            Follow these simple steps to get started and enhance your skills.
          </p>
        </div>
        
        <div className={styles.stepsWrapper}>
          <div className={`${styles.stepsTimeline} ${animatedElements.howItWorks ? styles.visible : ''}`}></div>
          <div className={`${styles.stepsContainer} ${animatedElements.howItWorks ? styles.visible : ''}`}>
            {howItWorksSteps.map((step, index) => (
              <Step 
                key={index}
                number={step.number}
                title={step.title}
                description={step.description}
                iconType={step.iconType}
                index={index}
              />
            ))}
          </div>
        </div>
        
        <div className={`${styles.ctaSection} ${animatedElements.howItWorks ? styles.fadeIn : ''}`}>
          <Button 
            as={Link} 
            to="/register" 
            variant="primary"
            size="lg"
            hoverEffect="shine"
            style={{
              padding: "1.2rem 2.5rem",
              borderRadius: "50px",
              fontWeight: "700",
              fontSize: "1.1rem",
              boxShadow: "0 10px 25px rgba(229, 62, 62, 0.3)"
            }}
          >
            Get Started Now
          </Button>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;