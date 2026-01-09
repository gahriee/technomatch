import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/common/Button";
import styles from "./NotFound.module.scss";

const COUNTDOWN_SECONDS = 5;

const NotFound = () => {
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [progress, setProgress] = useState(0); // 0 -> 1
  const rafIdRef = useRef(null);

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  useEffect(() => {
    const totalMs = COUNTDOWN_SECONDS * 1000;
    const start = performance.now();
    const end = start + totalMs;

    const tick = (now) => {
      const remaining = Math.max(0, end - now);
      const nextProgress = Math.min(1, (now - start) / totalMs);
      setProgress(nextProgress);
      setSecondsLeft(Math.ceil(remaining / 1000));
      if (remaining <= 0) {
        handleGoBack();
        return;
      }
      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  // Circle for SVG progress
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <section className={styles.notFound}>
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.badge}>404</div>
          <h1 className={styles.title}>Page Not Found</h1>
          <p className={styles.subtitle}>
            The page you are looking for doesn’t exist or has been moved.
          </p>

          <div className={styles.timerContainer} aria-label="Auto return timer">
            <svg
              className={styles.timerSvg}
              width="80"
              height="80"
              viewBox="0 0 80 80"
            >
              <circle
                className={styles.timerBg}
                cx="40"
                cy="40"
                r={radius}
                strokeWidth="6"
                fill="none"
              />
              <circle
                className={styles.timerProgress}
                cx="40"
                cy="40"
                r={radius}
                strokeWidth="6"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className={styles.timerLabel}>{secondsLeft}s</div>
          </div>

          <div className={styles.actions}>
            <Button
              onClick={handleGoBack}
              variant="primary"
              hoverEffect="shine"
              style={{
                padding: "0.9rem 1.8rem",
                borderRadius: "50px",
                fontWeight: 700,
              }}
            >
              Go Back
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NotFound;
