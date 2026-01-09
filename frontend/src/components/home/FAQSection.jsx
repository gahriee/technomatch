import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Button from '../common/Button'; 
import styles from './FAQSection.module.scss';

const FAQItem = ({ question, answer, index, activeIndex, setActiveIndex }) => {
  const isActive = activeIndex === index;
  const contentRef = useRef(null);

  return (
    <div className={`${styles.faqItem} ${isActive ? styles.activeItem : ''}`}>
      <button 
        className={styles.faqQuestion}
        onClick={() => setActiveIndex(isActive ? null : index)}
        aria-expanded={isActive}
      >
        <span>{question}</span>
        <div className={styles.faqIcon}>{isActive ? '-' : '+'}</div>
      </button>
      <div 
        className={styles.faqAnswer} 
        style={{ maxHeight: isActive ? `${contentRef.current.scrollHeight}px` : '0', }}
      >
        <div ref={contentRef} className={styles.faqAnswerContent}>{answer}</div>
      </div>
    </div>
  );
};

const FAQSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);
  const [activeFaqIndex, setActiveFaqIndex] = useState(null);
  
  const faqs = [
    { question: "How does the ranking system work?", answer: "Our ranking system uses an advanced ELO-based algorithm that considers your performance across various challenges, taking into account problem difficulty, solution efficiency, and consistency." },
    { question: "Can I use TechnoMatch to prepare for technical interviews?", answer: "Absolutely! Many users have successfully landed jobs at top tech companies after practicing with our platform. We offer specialized tracks that focus on common interview patterns." },
    { question: "Is TechnoMatch suitable for beginners?", answer: "Yes, TechnoMatch is designed for coders of all skill levels. Our Progressive Mode starts with fundamental concepts and gradually increases in complexity." },
    { question: "What programming languages are supported?", answer: "TechnoMatch currently supports JavaScript, Python, Java, C++, TypeScript, Go, Ruby, C#, PHP, Swift, and Kotlin." },
    { question: "How often are new challenges added?", answer: "We add new challenges weekly, ensuring fresh content for continuous learning." },
    { question: "Do you offer team or enterprise solutions?", answer: "Yes, we provide team and enterprise subscriptions with features like private leaderboards, custom challenges, and performance analytics." }
  ];

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); observer.unobserve(entry.target); }
    }, { threshold: 0.2 });
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => { if (sectionRef.current) observer.unobserve(sectionRef.current); };
  }, []);

  return (
    <section id="faq" className={styles.faq} ref={sectionRef}>
      <div className={styles.sectionDecoration}>
        <div className={styles.glowOrb}></div>
      </div>
      <div className={styles.container}>
        <div className={styles.faqHeader}>
          <h2 className={`${styles.sectionTitle} ${isVisible ? styles.animateIn : ''}`}>
            Frequently Asked <span>Questions</span>
          </h2>
          <p className={styles.sectionDescription}>
            Have questions about TechnoMatch? Find answers to the most common questions here.
          </p>
        </div>
        
        <div className={`${styles.faqGrid} ${isVisible ? styles.visible : ''}`}>
          {faqs.map((faq, index) => (
            <FAQItem 
              key={index}
              {...faq}
              index={index}
              activeIndex={activeFaqIndex}
              setActiveIndex={setActiveFaqIndex}
            />
          ))}
        </div>
        
        <div className={`${styles.faqCta} ${isVisible ? styles.fadeIn : ''}`}>
          <p>Still have questions?</p>
          <Button as={Link} to="/contact" variant="secondary" size="md" hoverEffect="shine"
            style={{ padding: "1.2rem 2.5rem", borderRadius: "50px", fontWeight: "700",fontSize: "1.1rem", boxShadow: "0 8px 20px rgba(0, 0, 0, 0.1)" }}>
            Contact Support
          </Button>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;