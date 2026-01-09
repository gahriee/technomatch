import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FaQuoteLeft, FaStar, FaArrowLeft, FaArrowRight } from 'react-icons/fa';
import styles from './TestimonialsSection.module.scss';

const Testimonial = ({ name, position, content, rating, index, isActive }) => {
  return (
    <div 
      className={`${styles.testimonial} ${isActive ? styles.activeTestimonial : ''}`}
      style={{ '--index': index }}
      aria-hidden={!isActive}
    >
      <div className={styles.testimonialContent}>
        <div className={styles.quoteIcon}>
          <FaQuoteLeft />
        </div>
        <p className={styles.testimonialText}>{content}</p>
        <div className={styles.ratingContainer}>
          {[...Array(5)].map((_, i) => (
            <span key={i} className={i < rating ? styles.starFilled : styles.star}>
              <FaStar />
            </span>
          ))}
        </div>
      </div>
      <div className={styles.testimonialAuthor}>
        <div className={styles.authorAvatar}>{name.charAt(0)}</div>
        <div className={styles.authorInfo}>
          <h4>{name}</h4>
          <p>{position}</p>
        </div>
      </div>
    </div>
  );
};

const TestimonialsSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);
  
  // Slider State
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [startX, setStartX] = useState(0);
  const [testimonialAutoplay, setTestimonialAutoplay] = useState(true);
  const intervalRef = useRef(null);

  const testimonials = [
    {
      name: "Sarah Johnson",
      position: "Senior Developer at TechCorp",
      content: "TechnoMatch revolutionized my approach to coding challenges. The progressive mode helped me build confidence, while the ranked competitions pushed me beyond what I thought possible.",
      rating: 5
    },
    {
      name: "Michael Chen",
      position: "Software Engineer at InnovateTech",
      content: "As someone preparing for technical interviews, the practice environment here is unmatched. The real-time feedback and detailed solutions helped me secure my dream job.",
      rating: 5
    },
    {
      name: "Emily Rodriguez",
      position: "CS Student at Stanford University",
      content: "I was struggling with data structures until I found TechnoMatch. The incremental difficulty progression made complex concepts click for me.",
      rating: 4
    },
    {
      name: "David Patel",
      position: "Lead Developer at StartupX",
      content: "Our entire engineering team uses TechnoMatch for skill development. The diverse range of challenges keeps everyone engaged.",
      rating: 5
    }
  ];

  // Animation Observer
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.2 });

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => { if (sectionRef.current) observer.unobserve(sectionRef.current); };
  }, []);

  // Slider Logic
  const nextTestimonial = useCallback(() => {
    setActiveTestimonial((prev) => (prev + 1) % testimonials.length);
  }, [testimonials.length]);
  
  const prevTestimonial = useCallback(() => {
    setActiveTestimonial((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  }, [testimonials.length]);
  
  const handleTouchStart = (e) => {
    setStartX(e.touches[0].clientX);
    setIsSwiping(true);
    setTestimonialAutoplay(false);
  };
  
  const handleTouchEnd = (e) => {
    if (!isSwiping) return;
    const endX = e.changedTouches[0].clientX;
    const diffX = startX - endX;
    
    // Swipe Threshold
    if (diffX > 50) nextTestimonial();
    else if (diffX < -50) prevTestimonial();
    
    setIsSwiping(false);
  };
  
  useEffect(() => {
    if (testimonialAutoplay) {
      intervalRef.current = setInterval(() => nextTestimonial(), 5000);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [testimonialAutoplay, nextTestimonial]);

  return (
    <section id="testimonials" className={styles.testimonials} ref={sectionRef}>
      <div className={styles.sectionDecoration}>
        <div className={styles.glowOrb}></div>
      </div>
      <div className={styles.container}>
        <h2 className={`${styles.sectionTitle} ${isVisible ? styles.animateIn : ''}`}>
          What Our <span>Users Say</span>
        </h2>
        
        <div 
          className={`${styles.testimonialsSlider} ${isVisible ? styles.visible : ''}`}
          onTouchStart={handleTouchStart}
          onTouchMove={() => {}} 
          onTouchEnd={handleTouchEnd}
        >
          <div className={styles.testimonialsContainer}>
            {testimonials.map((testimonial, index) => (
              <Testimonial
                key={index}
                {...testimonial}
                index={index}
                isActive={index === activeTestimonial}
              />
            ))}
          </div>
          
          <div className={styles.testimonialControls}>
            <button 
              className={styles.controlButton} 
              onClick={() => { prevTestimonial(); setTestimonialAutoplay(false); }}
              aria-label="Previous testimonial"
            >
              <FaArrowLeft />
            </button>
            <div className={styles.testimonialIndicators}>
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  className={`${styles.indicator} ${index === activeTestimonial ? styles.activeIndicator : ''}`}
                  onClick={() => { setActiveTestimonial(index); setTestimonialAutoplay(false); }}
                  aria-label={`Go to testimonial ${index + 1}`}
                />
              ))}
            </div>
            <button 
              className={styles.controlButton} 
              onClick={() => { nextTestimonial(); setTestimonialAutoplay(false); }}
              aria-label="Next testimonial"
            >
              <FaArrowRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;