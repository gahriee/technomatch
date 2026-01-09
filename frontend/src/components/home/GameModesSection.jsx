import React, { useState, useEffect, useRef } from 'react';
import { FaLightbulb, FaShieldAlt, FaCalendarAlt } from 'react-icons/fa';
import styles from './GameModesSection.module.scss'; // Import local styles

// Removed 'styles' prop, using module import
const FeatureCard = ({ title, description, iconType, index }) => {
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef(null);
  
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
    
    if (cardRef.current) {
      observer.observe(cardRef.current);
    }
    
    return () => {
      if (cardRef.current) {
        observer.unobserve(cardRef.current);
      }
    };
  }, []);

  let Icon;
  switch (iconType) {
    case 'progress':
      Icon = FaLightbulb;
      break;
    case 'ranked':
      Icon = FaShieldAlt;
      break;
    case 'contest':
      Icon = FaCalendarAlt;
      break;
    default:
      Icon = FaLightbulb;
  }

  return (
    <div
      ref={cardRef}
      className={`${styles.featureWrapper} ${isVisible ? styles.featureVisible : ''}`}
      style={{ '--animation-delay': `${index * 0.2}s` }}
    >
      <div className={styles.feature}>
        <div className={styles['feature-icon']}>
          <Icon />
        </div>
        <div className={styles['feature-content']}>
          <h3>{title}</h3>
          <div className={styles['feature-description']}>
            {description}
          </div>
        </div>
      </div>
    </div>
  );
};

// Removed 'styles' prop here too
const GameModesSection = ({ animatedElements, sectionRef }) => {
  const features = [
    {
      title: 'Progressive Mode',
      description: (
        <>
          <p>Start your coding journey with beginner-friendly challenges and gradually advance as your skills improve.</p>
          <p>Our structured learning path ensures that each challenge builds upon previous ones, providing a seamless progression from novice to expert.</p>
        </>
      ),
      iconType: 'progress',
    },
    {
      title: 'Ranked Mode',
      description: (
        <>
          <p>Battle it out in competitive matches to test your speed, accuracy, and problem-solving skills against peers.</p>
          <ul>
            <li><strong>Battle Royale</strong> – Compete against multiple coders in real-time challenges.</li>
            <li><strong>Blitz Mode</strong> – Solve problems under time pressure to earn maximum points.</li>
            <li><strong>Skill Matching</strong> – Face opponents of similar skill levels for fair competition.</li>
          </ul>
        </>
      ),
      iconType: 'ranked',
    },
    {
      title: 'Contests & Events',
      description: (
        <>
          <p>Join exclusive coding contests to gain exposure, win prizes, and boost your professional portfolio.</p>
          <ul>
            <li><strong>Weekly Contests</strong> – Regular challenges to keep your skills sharp and competitive.</li>
            <li><strong>Company Challenges</strong> – Solve real-world industry problems and get noticed by employers.</li>
          </ul>
        </>
      ),
      iconType: 'contest',
    },
  ];

  return (
    <section id="explore" className={styles.features} ref={sectionRef}>
      <div className={styles.sectionDecoration}>
        <div className={styles.glowOrb}></div>
      </div>
      <div className={styles.container}>
        <h2 className={`${styles.sectionTitle} ${animatedElements.features ? styles.animateIn : ''}`}>
          Explore Our <span>Game Modes</span>
        </h2>
        <p className={styles.sectionDescription}>
          Unleash your coding potential with our challenging and engaging game modes designed to improve your skills and boost your confidence.
        </p>
        <div className={`${styles.featuresGrid} ${animatedElements.features ? styles.contentVisible : ''}`}>
          {features.map((feature, index) => (
            <FeatureCard key={index} {...feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default GameModesSection;