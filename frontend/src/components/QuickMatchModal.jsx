import React, { useState, useEffect, useCallback } from 'react';
import { FaTimes, FaClock, FaSearch } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import Particles from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import { useMatch } from '../contexts/MatchContext';
import styles from './QuickMatchModal.module.scss';

const CLOSE_BUTTON_DELAY = 2000;

const QuickMatchModal = () => {
  const {
    isInQueue,
    queuePosition,
    queueStartTime,
    averageWaitTime,
    showModal,
    isLoading,
    error,
    getElapsedTime,
    formatTime,
    leaveQueue,
    hideMatchModal,
  } = useMatch();

  const [elapsedTime, setElapsedTime] = useState(0);
  const [isCloseable, setIsCloseable] = useState(false);

  const particlesInit = useCallback(async (engine) => {
    await loadSlim(engine);
  }, []);

  useEffect(() => {
    let interval;
    
    if (isInQueue && queueStartTime) {
      interval = setInterval(() => {
        setElapsedTime(getElapsedTime());
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isInQueue, queueStartTime, getElapsedTime]);

  useEffect(() => {
    if (showModal) {
      setIsCloseable(false);
      const timer = setTimeout(() => {
        setIsCloseable(true);
      }, CLOSE_BUTTON_DELAY);

      return () => clearTimeout(timer);
    }
  }, [showModal]);

  const handleClose = async () => {
    if (isLoading || !isCloseable) return;
    
    if (isInQueue) {
      await leaveQueue();
    }
    if (document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch (e) {}
    }
    hideMatchModal();
  };

  const modalVariants = {
    hidden: {
      opacity: 0,
      scale: 0.8,
      y: -20,
      transition: {
        duration: 0.2,
        ease: "easeOut"
      }
    },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.3,
        ease: "easeOut",
        type: "spring",
        stiffness: 300,
        damping: 30
      }
    },
    exit: {
      opacity: 0,
      scale: 0.8,
      y: -20,
      transition: {
        duration: 0.2,
        ease: "easeIn"
      }
    }
  };

  const overlayVariants = {
    hidden: {
      opacity: 0,
      transition: {
        duration: 0.2
      }
    },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.2
      }
    }
  };

  const particlesConfig = {
    background: {
      color: "transparent",
    },
    fpsLimit: 60,
    interactivity: {
      events: {
        onClick: {
          enable: true,
          mode: "push",
        },
        onHover: {
          enable: true,
          mode: "repulse",
        },
        resize: true,
      },
      modes: {
        push: {
          quantity: 4,
        },
        repulse: {
          distance: 200,
          duration: 0.4,
        },
      },
    },
    particles: {
      color: {
        value: "#ffffff",
      },
      links: {
        color: "#ffffff",
        distance: 150,
        enable: true,
        opacity: 0.4,
        width: 1,
      },
      move: {
        direction: "none",
        enable: true,
        outModes: {
          default: "bounce",
        },
        random: false,
        speed: 2,
        straight: false,
      },
      number: {
        density: {
          enable: true,
          area: 600,
        },
        value: 50,
      },
      opacity: {
        value: 0.5,
        random: true,
        animation: {
          enable: true,
          speed: 1,
          minimumValue: 0.1,
          sync: false,
        },
      },
      shape: {
        type: "circle",
      },
      size: {
        value: { min: 1, max: 5 },
        random: true,
        animation: {
          enable: true,
          speed: 2,
          minimumValue: 0.1,
          sync: false,
        },
      },
    },
    detectRetina: true,
  };

  return (
    <AnimatePresence>
      {showModal && (
        <motion.div 
          className={styles.modalOverlay}
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
        >
          <motion.div 
            className={styles.modal}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className={styles.particlesContainer}>
              <Particles
                id="bubble-particles"
                init={particlesInit}
                options={particlesConfig}
                style={{
                  width: '100%',
                  height: '100%',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                }}
              />
              <div className={styles.fallbackBubbles}>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
                <div className={styles.bubble}></div>
              </div>
            </div>
            
            <div className={styles.modalHeader}>
              <div className={styles.headerContent}>
                <div className={styles.queueInfo}>
                  <div className={styles.queueOrder}>
                    <FaSearch className={styles.searchIcon} />
                    Searching for match...
                  </div>
                  <div className={styles.sortInfo}>
                    <FaClock className={styles.timeIcon} />
                    {formatTime(elapsedTime)}
                  </div>
                </div>
                <div className={styles.closeButtonContainer}>
                  <button 
                    className={styles.closeButton}
                    onClick={handleClose}
                    title={isCloseable ? "Leave queue and close" : "Please wait..."}
                    disabled={isLoading || !isCloseable}
                    style={{ 
                      opacity: isCloseable ? 1 : 0.5, 
                      cursor: isCloseable ? 'pointer' : 'not-allowed' 
                    }}
                  >
                    <FaTimes />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default QuickMatchModal;