import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Split from "react-split";
import Editor from "@monaco-editor/react";
import Select from "../../components/common/Select";
import Button from "../../components/common/Button";
import ModuleLoader from "../../components/common/ModuleLoader";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import { useAuth } from "../../contexts/AuthContext";
import { useMatch } from "../../contexts/MatchContext";
import { apiRequest } from "../../utils/apiRequests";
import { getEcho } from "../../utils/echo";
import axios from "axios";
import styles from "./RankedMatch.module.scss";
import { 
  FaPaperPlane, 
  FaTrophy, 
  FaClock, 
  FaChevronLeft, 
  FaChevronRight, 
  FaCodeBranch,
  FaExclamationTriangle
} from "react-icons/fa";

const languageOptions = [
  { value: 71, label: "Python (3.8.1)", monaco: "python", comment: "# Python Language" },
  { value: 62, label: "Java (OpenJDK 13)", monaco: "java", comment: "// Java Language" },
  { value: 52, label: "C (GCC 9.2.0)", monaco: "c", comment: "// C Language" },
];

const fontFamilyOptions = [
  { value: "Consolas", label: "Consolas" },
  { value: "Courier New", label: "Courier New" },
  { value: "Monaco", label: "Monaco" },
  { value: "Menlo", label: "Menlo" },
];

const fontSizeOptions = [
  { value: 10, label: "10px" },
  { value: 12, label: "12px" },
  { value: 14, label: "14px" },
  { value: 16, label: "16px" },
  { value: 18, label: "18px" },
  { value: 20, label: "20px" },
];

const themeOptions = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "hc-black", label: "High Contrast" },
];

const RankedMatch = () => {
  const { lobbyId } = useParams();
  const navigate = useNavigate();
  const { token, userId, logout } = useAuth();
  const { refreshQueueStatus, triggerStatusCheck, triggerMatchFinishedCheck } = useMatch();
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(!document.hidden);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [match, setMatch] = useState(null);
  const [selectedProblem, setSelectedProblem] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState(languageOptions[0].value);
  const [ideTheme, setIdeTheme] = useState("dark");
  const [fontFamily, setFontFamily] = useState("Consolas");
  const [fontSize, setFontSize] = useState(14);
  const [code, setCode] = useState({});
  const [submissionResults, setSubmissionResults] = useState({});
  const [selectedTestCase, setSelectedTestCase] = useState(0);
  const [detailTab, setDetailTab] = useState("instructions");
  const [submissionStatus, setSubmissionStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isTestCaseCollapsed, setIsTestCaseCollapsed] = useState(false);
  const [scores, setScores] = useState({});
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [remainingTime, setRemainingTime] = useState(null);
  const [hasFinished, setHasFinished] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [matchResults, setMatchResults] = useState(null);
  const [isFinishingMatch, setIsFinishingMatch] = useState(false);
  
  const [lobbyStatus, setLobbyStatus] = useState(null);
  const [showFullscreenWarning, setShowFullscreenWarning] = useState(false);
  const [fullscreenWarningCountdown, setFullscreenWarningCountdown] = useState(10);
  const [altTabCount, setAltTabCount] = useState(0);
  const [isFullscreenWarningActive, setIsFullscreenWarningActive] = useState(false);
  const [isSubmittingNow, setIsSubmittingNow] = useState(false);
  const [isSubmittingSolution, setIsSubmittingSolution] = useState(false);
  const [isPageLoaded, setIsPageLoaded] = useState(false);
  const fullscreenWarningTimer = useRef(null);
  const isProcessingAltTab = useRef(false);
  const lastAltTabTime = useRef(0);
  const lastFullscreenExitTime = useRef(0);
  const lastBlurTime = useRef(0);
  
  const startCountdownTimer = useCallback(() => {
    if (fullscreenWarningTimer.current) {
      clearInterval(fullscreenWarningTimer.current);
    }
    
    fullscreenWarningTimer.current = setInterval(() => {
      setFullscreenWarningCountdown((prev) => {
        if (prev <= 1) {
          setShowFullscreenWarning(false);
          setIsFullscreenWarningActive(false);
          isProcessingAltTab.current = false;
          if (fullscreenWarningTimer.current) {
            clearInterval(fullscreenWarningTimer.current);
          }
          confirmFinish(true, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const stopCountdownTimer = useCallback(() => {
    if (fullscreenWarningTimer.current) {
      clearInterval(fullscreenWarningTimer.current);
      fullscreenWarningTimer.current = null;
    }
  }, []);

  
  const windowSize = useRef({ 
    width: window.innerWidth,
    height: window.innerHeight 
  });

  const fetchAltTabCount = useCallback(async () => {
    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        `/api/student/ranked/lobbies/${lobbyId}/alt-tab-count`,
        {},
        'get',
        headers
      );
      if (response?.alt_tab_count !== undefined) {
        setAltTabCount(response.alt_tab_count);
        return response.alt_tab_count;
      }
      return 0;
    } catch (err) {
      return 0;
    }
  }, [token, lobbyId]);

  const handleCloseCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
    sessionStorage.setItem('cameFromRankedMatch', 'true');
    sessionStorage.setItem('matchJustFinished', 'true');
    
    setTimeout(() => {
      refreshQueueStatus();
      triggerMatchFinishedCheck(lobbyId);
    }, 2000);
  }, [refreshQueueStatus, triggerMatchFinishedCheck, lobbyId]);

  const handleModalTransition = useCallback((isAltTabLimit = false) => {
    if (isAltTabLimit) {
      setShowFullscreenWarning(false);
      setIsFullscreenWarningActive(false);
      stopCountdownTimer();
      setTimeout(() => setShowCompletionModal(true), 200);
    } else {
      setShowCompletionModal(true);
    }
  }, [stopCountdownTimer]);

  const totalScore = useMemo(() => {
    const localTotal = Object.values(scores).reduce((acc, score) => acc + score, 0);
    
    if (localTotal === 0 && lobbyStatus?.players) {
      const currentUserHistory = lobbyStatus.players.find(p => p.user_id === userId);
      if (currentUserHistory?.total_score) {
        return currentUserHistory.total_score;
      }
    }
    
    return localTotal;
  }, [scores, lobbyStatus, userId]);

  const confirmFinish = useCallback(async (isAutoFinish = false, isAltTabLimit = false) => {
    if (hasFinished || isFinishingMatch) return;

    setIsFinishingMatch(true);
    setIsSubmittingSolution(true);
    
    if (!isAltTabLimit) {
      setShowFullscreenWarning(false);
      setIsFullscreenWarningActive(false);
      stopCountdownTimer();
    }

    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const currentAltTabCount = await fetchAltTabCount();
      
      const response = await apiRequest(
        `/api/student/ranked/lobbies/${lobbyId}/finish`,
        {
          alt_tab_count: currentAltTabCount,
          is_alt_tab_limit: isAltTabLimit
        },
        'post',
        headers
      );
      
      setMatchResults({
        totalScore: response?.data?.total_score || response?.total_score || totalScore,
        isTimeout: isAutoFinish,
        matchEnded: response?.data?.match_ended || response?.match_ended || false,
        isAltTabLimit: isAltTabLimit
      });
      
      setHasFinished(true);
      setIsSubmittingSolution(false);
      handleModalTransition(isAltTabLimit);
      
      setTimeout(() => {
        handleCloseCompletionModal();
      }, 5000);
      
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || "There was a problem submitting your solution. Your progress might still be saved.";
      
      if (err.response?.status === 400) {
        if (errorMessage.includes('already finished') || errorMessage.includes('Lobby is already finished')) {
          setHasFinished(true);
          setIsSubmittingSolution(false);
          setMatchResults({
            totalScore: totalScore,
            isTimeout: isAutoFinish,
            matchEnded: true
          });
          
          if (isAltTabLimit) {
            setShowFullscreenWarning(false);
            setIsFullscreenWarningActive(false);
            stopCountdownTimer();
            setTimeout(() => setShowCompletionModal(true), 200);
          } else {
            setShowCompletionModal(true);
          }
          
          setTimeout(() => handleCloseCompletionModal(), 5000);
        } else {
          setError(errorMessage);
        }
      } else if (err.response?.status === 404) {
        setError("Match not found. You may have already finished or the match has ended.");
      } else if (err.response?.status === 401) {
        logout();
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsFinishingMatch(false);
      setIsSubmittingSolution(false);
      if (!isAutoFinish) {
        setShowFinishModal(false);
      }
    }
  }, [hasFinished, isFinishingMatch, token, lobbyId, totalScore, logout, navigate, fetchAltTabCount, refreshQueueStatus, stopCountdownTimer]);

  const handleSubmitNow = useCallback(async () => {
    setIsSubmittingNow(true);
    try {
      await confirmFinish(true, true);
    } finally {
      setIsSubmittingNow(false);
    }
  }, [confirmFinish]);

  const trackAltTab = useCallback(async () => {
    if (hasFinished || isFinishingMatch || !isPageLoaded) return;
    
    const now = Date.now();
    if (now - lastAltTabTime.current < 500) return;
    lastAltTabTime.current = now;
    
    if (isFullscreenWarningActive || isProcessingAltTab.current) return;
    
    isProcessingAltTab.current = true;
    
    setShowFullscreenWarning(true);
    setIsFullscreenWarningActive(true);
    setFullscreenWarningCountdown(10);
    
    startCountdownTimer();
    
    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      
      const response = await apiRequest(
        `/api/student/ranked/lobbies/${lobbyId}/track-alt-tab`,
        {},
        'post',
        headers
      );
      
      const currentCount = response?.alt_tab_count !== undefined ? response.alt_tab_count : 0;
      setAltTabCount(currentCount);
      
      if (currentCount >= 5) {
        setShowFullscreenWarning(false);
        setIsFullscreenWarningActive(false);
        isProcessingAltTab.current = false;
        if (fullscreenWarningTimer.current) {
          clearInterval(fullscreenWarningTimer.current);
        }
        await confirmFinish(true, true);
        return;
      }
      
    } catch (err) {
      console.warn('Alt-tab tracking failed:', err.message);
    }
  }, [hasFinished, isFinishingMatch, token, lobbyId, isFullscreenWarningActive, startCountdownTimer, isPageLoaded]);

  const handleFullscreenExit = useCallback(() => {
    if (hasFinished || isFinishingMatch) return;
    
    const now = Date.now();
    if (now - lastAltTabTime.current < 200) return;
    lastAltTabTime.current = now;
    
    if (document.fullscreenElement || document.webkitFullscreenElement || 
        document.mozFullScreenElement || document.msFullscreenElement) {
      try {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          document.msExitFullscreen();
        }
      } catch (err) {
        console.error('Error exiting fullscreen:', err);
      }
    }
    
    if (!isFullscreenWarningActive) {
      trackAltTab();
    }
  }, [hasFinished, isFinishingMatch, isFullscreenWarningActive, trackAltTab]);

  useEffect(() => {
    const checkFullscreen = () => {
      const isInFullscreen = !!(
        document.fullscreenElement || 
        document.webkitFullscreenElement || 
        document.mozFullScreenElement || 
        document.msFullscreenElement
      );
      setIsFullscreen(isInFullscreen);
    };

    checkFullscreen();
    const events = [
      'fullscreenchange',
      'webkitfullscreenchange', 
      'mozfullscreenchange',
      'MSFullscreenChange'
    ];

    events.forEach(event => {
      document.addEventListener(event, checkFullscreen);
    });

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, checkFullscreen);
      });
    };
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(!document.hidden);
    };

    const handleBlur = () => {
      setIsPageVisible(false);
      
      const now = Date.now();
      if (now - lastBlurTime.current < 300) return;
      lastBlurTime.current = now;
      
      if (!hasFinished && !isFinishingMatch && isFullscreen && !isFullscreenWarningActive) {
        handleFullscreenExit();
      }
    };
    
    const handleFocus = () => {
      setIsPageVisible(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
    };
  }, [hasFinished, isFinishingMatch, isFullscreen, isFullscreenWarningActive, handleFullscreenExit]);

  const selectedLanguageOption = useMemo(() => 
    languageOptions.find((lang) => lang.value === selectedLanguage),
  [selectedLanguage]);

  const monacoTheme = useMemo(() => 
    ideTheme === "light" ? "vs" : ideTheme === "dark" ? "vs-dark" : "hc-black",
  [ideTheme]);

  const editorOptions = useMemo(() => ({
    minimap: { enabled: false },
    fontSize: fontSize,
    fontFamily: fontFamily,
    automaticLayout: true,
    padding: { top: 15 },
    scrollBeyondLastLine: false,
    lineNumbers: "on",
    renderLineHighlight: "all",
    cursorBlinking: "smooth",
  }), [fontSize, fontFamily]);

  const formatTime = useCallback((seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs < 10 ? "0" : ""}${secs}`;
  }, []);

  const isErrorStatus = useCallback((status) => {
    if (!status) return false;
    const errorStatuses = ['Error', 'Wrong Answer', 'Time Limit Exceeded', 'Runtime Error', 'Compilation Error', 'Submission Error'];
    return errorStatuses.includes(status);
  }, []);

  const handleReturnToFullscreen = useCallback(async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (document.documentElement.webkitRequestFullscreen) {
        await document.documentElement.webkitRequestFullscreen();
      } else if (document.documentElement.mozRequestFullScreen) {
        await document.documentElement.mozRequestFullScreen();
      } else if (document.documentElement.msRequestFullscreen) {
        await document.documentElement.msRequestFullscreen();
      } else {
        window.focus();
      }
      
      setTimeout(() => {
        const isInFullscreen = !!(
          document.fullscreenElement || 
          document.webkitFullscreenElement || 
          document.mozFullScreenElement || 
          document.msFullscreenElement
        );
        
        if (isInFullscreen) {
          setShowFullscreenWarning(false);
          setIsFullscreenWarningActive(false);
          setFullscreenWarningCountdown(10);
          stopCountdownTimer();
        }
      }, 100);
    } catch (err) {
      console.error('Failed to enter fullscreen:', err);
    }
  }, []);

  const handlePageVisibilityChange = useCallback(() => {
    if (hasFinished || isFinishingMatch) return;
    
      if (!isPageVisible && !isFullscreenWarningActive) {
        trackAltTab();
      } else if (isPageVisible && isFullscreenWarningActive) {
      if (isFullscreen) {
        setShowFullscreenWarning(false);
        setIsFullscreenWarningActive(false);
        setFullscreenWarningCountdown(10);
        stopCountdownTimer();
      }
    }
  }, [hasFinished, isFinishingMatch, isPageVisible, isFullscreen, isFullscreenWarningActive, trackAltTab, stopCountdownTimer]);

  const checkLobbyStatus = useCallback(async () => {
    if (hasFinished || !match?.lobby) return;

    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        `/api/student/ranked/lobbies/${lobbyId}/status`,
        {},
        'get',
        headers
      );

      if (response?.data) {
        const lobbyData = response.data;
        setLobbyStatus(lobbyData);

        const currentUserHistory = lobbyData.players?.find(p => p.user_id === userId);
        if (currentUserHistory?.per_problem_scores && match?.problems) {
          const backendScores = {};
          match.problems.forEach(problem => {
            const problemScore = currentUserHistory.per_problem_scores[problem.id.toString()];
            if (problemScore !== undefined) {
              backendScores[problem.id] = problemScore;
            }
          });
          
          const localTotal = Object.values(scores).reduce((acc, score) => acc + score, 0);
          if (localTotal === 0 || Object.keys(backendScores).length > 0) {
            setScores(prevScores => ({
              ...prevScores,
              ...backendScores
            }));
          }
        }
        if (currentUserHistory?.per_testcase_scores && match?.problems) {
          const backendTestCaseScores = {};
          match.problems.forEach(problem => {
            const problemTestCaseScores = currentUserHistory.per_testcase_scores[problem.id.toString()];
            if (problemTestCaseScores && Array.isArray(problemTestCaseScores)) {
              const testCaseResults = [];
              problemTestCaseScores.forEach((score, index) => {
                testCaseResults.push({
                  status: score > 0 ? "Accepted" : "Wrong Answer",
                  stdout: "",
                  stderr: "",
                  time: 0,
                  memory: 0,
                  testCaseInput: "",
                  testCaseExpected: "",
                });
              });
              backendTestCaseScores[problem.id] = testCaseResults;
            }
          });
          
          if (Object.keys(backendTestCaseScores).length > 0) {
            setSubmissionResults(prevResults => ({
              ...prevResults,
              ...backendTestCaseScores
            }));
          }
        }
      }
    } catch (err) {
      console.error('Error checking lobby status in RankedMatch:', err);
    }
  }, [hasFinished, match?.lobby, token, lobbyId, userId, scores]);

  useEffect(() => {
    const savedScores = localStorage.getItem(`ranked-match-scores-${lobbyId}`);
    if (savedScores) {
      try {
        setScores(JSON.parse(savedScores));
      } catch(e) {}
    }
    
    const savedResults = localStorage.getItem(`ranked-match-results-${lobbyId}`);
    if (savedResults) {
      try {
        setSubmissionResults(JSON.parse(savedResults));
      } catch(e) {}
    }
  }, [lobbyId]);

  useEffect(() => {
    localStorage.setItem(`ranked-match-scores-${lobbyId}`, JSON.stringify(scores));
  }, [scores, lobbyId]);

  useEffect(() => {
    localStorage.setItem(`ranked-match-results-${lobbyId}`, JSON.stringify(submissionResults));
  }, [submissionResults, lobbyId]);

  useEffect(() => {
    const fetchData = async () => {
      if (!token || !userId) {
        setError("You need to be logged in to access this match.");
        setLoading(false);
        navigate("/login");
        return;
      }

      try {
        const headers = { headers: { Authorization: `Bearer ${token}` } };

        const matchResp = await apiRequest(`/api/student/ranked/lobbies/${lobbyId}`, {}, 'get', headers);
        
        const matchData = matchResp?.data || matchResp;

        if (!matchData?.problems || matchData.problems.length === 0) {
          throw new Error("No problems available for this match.");
        }

        setMatch(matchData);

        await fetchAltTabCount();
        const initialCode = {};
        matchData.problems.forEach((problem) => {
          const savedCode = localStorage.getItem(
            `ranked-match-code-${lobbyId}-${problem.id}-${selectedLanguage}`
          );
          initialCode[problem.id] = savedCode || problem.templates?.[selectedLanguage] || 
            languageOptions.find((lang) => lang.value === selectedLanguage).comment;
        });
        setCode(initialCode);
        
        setLoading(false);
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate("/login");
          return;
        }
        
        if (err.status === 410) {
          setHasFinished(true);
          refreshQueueStatus();
          return;
        } else if (err.status === 400 && 
          (err.message?.includes("not active") ||
           err.message?.includes("not started") ||
           err.message?.includes("ended"))) {
          refreshQueueStatus();
          return;
        } else {
          setError(err.message || "Failed to load match data.");
        }
        
        setLoading(false);
      }
    };

    const updateWindowSize = () => {
      windowSize.current = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
    };

    fetchData();
    updateWindowSize();
    window.addEventListener("resize", updateWindowSize);
    
    const loadTimer = setTimeout(() => {
      setIsPageLoaded(true);
    }, 1000);
    
    return () => {
      window.removeEventListener("resize", updateWindowSize);
      clearTimeout(loadTimer);
    };
  }, [lobbyId, token, userId, navigate, logout, selectedLanguage, refreshQueueStatus]);

  useEffect(() => {
    if (!match?.lobby?.end_time || hasFinished) {
      return;
    }

    const endTime = new Date(match.lobby.end_time).getTime();
    const currentTime = Date.now();

    if (currentTime >= endTime) {
      setRemainingTime(0);
      confirmFinish(true);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const timeLeft = Math.max(0, Math.floor((endTime - now) / 1000));
      
      setRemainingTime(timeLeft);

      if (timeLeft === 0 && !hasFinished) {
        confirmFinish(true);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [match, hasFinished]);

  useEffect(() => {
    if (hasFinished || isFinishingMatch) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Tab' && event.altKey && isFullscreen && !isFullscreenWarningActive && !isFinishingMatch) {
        event.preventDefault();
        handleFullscreenExit();
      }
    };

    const startDelay = setTimeout(() => {
      if (!isFullscreen && !isFullscreenWarningActive && !isFinishingMatch) {
        trackAltTab();
      }
    }, 500);

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(startDelay);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [hasFinished, isFinishingMatch, isFullscreen, isFullscreenWarningActive, trackAltTab, handleFullscreenExit]);

  useEffect(() => {
    if (hasFinished || isFinishingMatch) return;

    const handleFullscreenChange = () => {
      const isInFullscreen = !!(
        document.fullscreenElement || 
        document.webkitFullscreenElement || 
        document.mozFullScreenElement || 
        document.msFullscreenElement
      );
      
      const now = Date.now();
      if (now - lastFullscreenExitTime.current < 200) return;
      lastFullscreenExitTime.current = now;
      
      if (!isInFullscreen && !isFinishingMatch) {
        handleFullscreenExit();
      }
    };

    const events = [
      'fullscreenchange',
      'webkitfullscreenchange', 
      'mozfullscreenchange',
      'MSFullscreenChange'
    ];

    events.forEach(event => {
      document.addEventListener(event, handleFullscreenChange);
    });

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleFullscreenChange);
      });
    };
  }, [hasFinished, isFinishingMatch, handleFullscreenExit]);

  useEffect(() => {
    if (hasFinished || isFinishingMatch) return;

    handlePageVisibilityChange();
  }, [hasFinished, isFinishingMatch, isPageVisible, handlePageVisibilityChange]);

  useEffect(() => {
    if (hasFinished || isFinishingMatch || !isFullscreenWarningActive) return;

    const isInFullscreen = !!(
      document.fullscreenElement || 
      document.webkitFullscreenElement || 
      document.mozFullScreenElement || 
      document.msFullscreenElement
    );
    
    if (isFullscreen || isInFullscreen) {
      setShowFullscreenWarning(false);
      setIsFullscreenWarningActive(false);
      setFullscreenWarningCountdown(10);
      isProcessingAltTab.current = false;
      stopCountdownTimer();
    }
  }, [hasFinished, isFinishingMatch, isFullscreen, isFullscreenWarningActive, stopCountdownTimer]);

  useEffect(() => {
    if (hasFinished || !match?.lobby || !token) return;

    const echo = getEcho(token);
    if (!echo) return;

    const channel = echo.channel(`lobby.${match.lobby.id}`);
    
    channel.listen('.score-updated', (data) => {
      checkLobbyStatus();
    });

    return () => {};
  }, [hasFinished, match?.lobby, token, checkLobbyStatus]);

  const handleProblemChange = useCallback((e) => {
    const index = typeof e === "object" && e?.target ? e.target.value : e;
    setSelectedProblem(Number(index));
    setSelectedTestCase(0);
    setSubmissionStatus(null);
  }, []);

  const handleLanguageChange = useCallback((e) => {
    const value = typeof e === "object" && e?.target ? e.target.value : e;
    setSelectedLanguage(value);
    if (match?.problems) {
      const newCode = {};
      match.problems.forEach((problem) => {
        const savedCode = localStorage.getItem(
          `ranked-match-code-${lobbyId}-${problem.id}-${value}`
        );
        newCode[problem.id] = savedCode || problem.templates?.[value] || 
          languageOptions.find((lang) => lang.value === value).comment;
      });
      setCode(newCode);
    }
  }, [match?.problems, lobbyId, selectedLanguage]);

  const handleCodeChange = useCallback((newCode) => {
    const currentProblem = match?.problems?.[selectedProblem];
    if (currentProblem) {
      setCode(prev => ({
        ...prev,
        [currentProblem.id]: newCode
      }));
      localStorage.setItem(
        `ranked-match-code-${lobbyId}-${currentProblem.id}-${selectedLanguage}`,
        newCode
      );
    }
  }, [match?.problems, selectedProblem, lobbyId, selectedLanguage]);

  const JUDGE0_API_URL = "https://judge0-ce.p.rapidapi.com/submissions";
  const JUDGE0_API_HOST = "judge0-ce.p.rapidapi.com";
  const JUDGE0_API_KEY = import.meta.env.VITE_JUDGE0_API_KEY;

  const handleSubmit = useCallback(async () => {
    if (!match?.problems?.[selectedProblem]) return;
    setIsSubmitting(true);
    
    try {
      const testCases = match.problems[selectedProblem].test_cases || [];
      if (!testCases.length) throw new Error("No test cases available for this problem.");

      const results = [];
      for (const testCase of testCases) {
        const stdin = testCase.input || "";
        const expectedOutput = testCase.expected_output || "";
        const driverCode = code[match.problems[selectedProblem].id]?.trim() || "";

        const judge0Response = await axios.post(
          JUDGE0_API_URL,
          {
            source_code: driverCode,
            language_id: selectedLanguage,
            stdin: stdin,
            expected_output: expectedOutput,
            base64_encoded: false,
          },
          {
            headers: {
              "Content-Type": "application/json",
              "X-RapidAPI-Key": JUDGE0_API_KEY,
              "X-RapidAPI-Host": JUDGE0_API_HOST,
            },
          }
        );

        const submissionToken = judge0Response.data.token;

        let result;
        for (let i = 0; i < 20; i++) {
          await new Promise((resolve) => setTimeout(resolve, 2000));
          const statusResponse = await axios.get(
            `${JUDGE0_API_URL}/${submissionToken}`,
            {
              headers: {
                "X-RapidAPI-Key": JUDGE0_API_KEY,
                "X-RapidAPI-Host": JUDGE0_API_HOST,
              },
              params: {
                base64_encoded: false,
                fields: "stdout,stderr,status,time,memory",
              },
            }
          );

          const status = statusResponse.data.status.id;
          if (status === 3 || status > 3) {
            result = statusResponse.data;
            break;
          }
        }

        if (!result) throw new Error("Code execution timed out. Please try again.");

        results.push({
          status: result.status.description,
          stdout: result.stdout || "",
          stderr: result.stderr || "",
          time: result.time,
          memory: result.memory,
          testCaseInput: stdin,
          testCaseExpected: expectedOutput,
        });
      }

      if (!results.length) return;

      const testCaseResults = results.map((result) => result.status);
      const allAccepted = testCaseResults.every((r) => r === "Accepted");

      setSubmissionResults((prev) => ({
        ...prev,
        [match.problems[selectedProblem].id]: results
      }));
      setSubmissionStatus(allAccepted ? "accepted" : "rejected");

      const headers = { headers: { Authorization: `Bearer ${token}` } };
      
      try {
        const response = await apiRequest(
          `/api/student/ranked/submissions`,
          {
            lobby_id: lobbyId,
            problem_id: match.problems[selectedProblem].id,
            language_id: selectedLanguage,
            source_code: code[match.problems[selectedProblem].id],
            test_case_results: testCaseResults,
          },
          'post',
          headers
        );
        
        const serverScore = response?.data?.score || 0;
        setScores((prev) => ({ ...prev, [match.problems[selectedProblem].id]: serverScore }));
        
        triggerStatusCheck(lobbyId);
        setTimeout(() => {
          triggerMatchFinishedCheck(lobbyId);
        }, 1000);
      } catch (backendErr) {
        console.warn('Backend sync failed, but code executed:', backendErr);
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || "Failed to submit. Please try again.";
      setSubmissionStatus("rejected");
      
      const formattedError = {
        status: "Submission Error",
        stdout: "",
        stderr: errorMessage,
        time: 0,
        memory: 0,
        testCaseInput: "",
        testCaseExpected: "",
      };
      
      setSubmissionResults((prev) => ({
        ...prev,
        [match.problems[selectedProblem].id]: [formattedError],
      }));
      
      if (err.status === 401) {
        logout();
        navigate("/login");
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [code, match?.problems, selectedProblem, selectedLanguage, lobbyId, token, logout, navigate]);

  const handleFinish = useCallback(() => {
    setShowFinishModal(true);
  }, []);

  const cancelFinish = useCallback(() => {
    setShowFinishModal(false);
  }, []);

  const renderTestCaseResult = useCallback((result, index) => {
    if (!result) return null;
    
    if (result.status === "Error" || result.status === "Submission Error") {
      return (
        <div className={`${styles.outputSection} ${styles.errorResult}`}>
          <strong>Error:</strong>
          <p>{result.message || result.stderr || "An unknown error occurred."}</p>
          <div className={styles.errorNote}>
            <FaExclamationTriangle /> 
            <span>Please check your code and try again.</span>
          </div>
        </div>
      );
    }
    
    return (
      <>
        <div className={`${styles.outputSection} ${
          result.status === "Accepted" ? styles.success : styles.wrongAnswer
        }`}>
          <strong>Your Output:</strong>
          <p>
            {result.stdout || result.stderr || "No output"}
          </p>
        </div>
        <div className={styles.outputSection}>
          <strong>Status:</strong>
          <p className={result.status === "Accepted" ? styles.successText : styles.errorText}>
            {result.status}
          </p>
          {result.status !== "Accepted" && (
            <div className={styles.statusNote}>
              <FaExclamationTriangle /> Your solution didn't pass this test case
            </div>
          )}
        </div>
      </>
    );
  }, []);

  if (loading) {
    return <ModuleLoader title="Loading Match" message="Preparing the competitive environment..." />;
  }
  
  return (
    <div className={styles.container}>
      
      {showCompletionModal && matchResults && (
        <div className={styles.successModal}>
          <div className={styles.modalContent}>
            <div className={styles.successIcon}>
              <FaTrophy size={40} />
            </div>
            <h2>
              {matchResults.isTimeout ? "Time's Up!" : 
               matchResults.isAltTabLimit ? "Auto-Submitted!" : 
               "Solution Submitted!"}
            </h2>
            <p>
              Your final score: <span className={styles.highlight}>{matchResults.totalScore}/30</span>
            </p>
            {matchResults.isAltTabLimit && (
              <p className={styles.altTabNote}>
                Your work was automatically submitted due to multiple fullscreen violations.
              </p>
            )}
            {matchResults.matchEnded && (
              <p className={styles.matchEndedNote}>
                The match has ended for all participants.
              </p>
            )}
            {!matchResults.matchEnded && !matchResults.isAltTabLimit && (
              <p className={styles.continueNote}>
                Your opponent is still working. You can view the match results and wait for them to finish.
              </p>
            )}
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={showFullscreenWarning}
        title="Return to Fullscreen"
        icon={<FaExclamationTriangle />}
        confirmText="Return to Fullscreen"
        cancelText="Submit Now"
        onConfirm={handleReturnToFullscreen}
        onCancel={handleSubmitNow}
        cancelLoading={isSubmittingNow}
      >
        {altTabCount < 5 ? (
          <>
            <p>You've left fullscreen mode. Please return to fullscreen to continue the match.</p>
            
            <div className={styles.countdownContainer}>
              <div className={styles.countdownCircle}>
                {fullscreenWarningCountdown}
              </div>
            </div>
            
            <p className={styles.warningText}>
              <strong>Warning:</strong> You have {fullscreenWarningCountdown} seconds to return to fullscreen, 
              or your work will be automatically submitted.
            </p>
            <p className={styles.altTabCount}>
              Alt-tab attempts: <span className={styles.count}>{altTabCount}/5</span>
            </p>
          </>
        ) : (
          <>
            <p><strong>Final Warning!</strong> This is your last chance to return to fullscreen.</p>
            
            <div className={styles.countdownContainer}>
              <div className={styles.countdownCircle}>
                {fullscreenWarningCountdown}
              </div>
            </div>
            
            <p className={styles.warningText}>
              <strong>Final Warning:</strong> You have {fullscreenWarningCountdown} seconds to return to fullscreen, 
              or your work will be automatically submitted.
            </p>
            <p className={styles.altTabCount}>
              Alt-tab attempts: <span className={styles.count}>{altTabCount}/5</span>
            </p>
          </>
        )}
      </ConfirmationModal>

      <div className={styles.topBar}>
        <h1>Ranked Match</h1>
        <div className={styles.matchInfo}>
          {remainingTime !== null && (
            <div className={`${styles.timer} ${remainingTime <= 300 ? styles.timerWarning : ''}`}>
              <FaClock /> {formatTime(remainingTime)}
            </div>
          )}
          <div className={styles.score}>
            <span>Score:</span> <strong>{totalScore}/30</strong>
          </div>
          
        </div>
      </div>

      <Split className={styles.split} sizes={[60, 40]} minSize={200} gutterSize={5} direction="horizontal">
        <div className={styles.leftPanel}>
          <div className={styles.problemNavigation}>
            {match?.problems?.map((problem, index) => (
              <button
                key={problem.id}
                className={`${styles.problemTab} ${selectedProblem === index ? styles.active : ''}`}
                onClick={() => handleProblemChange(index)}
              >
                {problem.title}
                <span 
                  className={styles.difficultyBadge}
                  data-difficulty={problem.difficulty.toLowerCase()}
                >
                  {problem.difficulty}
                </span>
                <span className={styles.problemScore}>
                  {scores[problem.id] || 0}/10
                </span>
              </button>
            ))}
          </div>

          <div className={styles.editorSettingsContainer}>
            <div>
              <Select
                id="language-ranked"
                options={languageOptions}
                value={selectedLanguage}
                onChange={handleLanguageChange}
                placeholder="Language"
                floatingLabel
              />
              <Select
                id="font-family-ranked"
                options={fontFamilyOptions}
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                placeholder="Font Family"
                floatingLabel
              />
              <Select
                id="font-size-ranked"
                options={fontSizeOptions}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                placeholder="Font Size"
                floatingLabel
              />
              <Select
                id="theme-ranked"
                options={themeOptions}
                value={ideTheme}
                onChange={(e) => setIdeTheme(e.target.value)}
                placeholder="Theme"
                floatingLabel
              />
            </div>
          </div>

          <div className={styles.editorContainer}>
            <Editor
              height="100%"
              language={selectedLanguageOption.monaco}
              theme={monacoTheme}
              value={code[match?.problems?.[selectedProblem]?.id] || ""}
              onChange={handleCodeChange}
              options={editorOptions}
            />
          </div>

          <div className={styles.buttonContainer}>
            <Button
              variant="primary"
              hoverEffect="shine"
              onClick={handleSubmit}
              disabled={isSubmitting || hasFinished}
            >
              <span className={styles.icon}><FaPaperPlane /></span> {isSubmitting ? 'Submitting...' : 'Submit'}
            </Button>
            <Button
              variant="success"
              hoverEffect="shine"
              onClick={handleFinish}
              disabled={hasFinished}
            >
              <span className={styles.icon}><FaTrophy /></span> Submit Solution
            </Button>
          </div>
        </div>

        <div className={styles.rightPanel}>
          <div className={styles.tabSection}>
            <div className={styles.sectionHeader}>
              <h2><span className={styles.icon}><FaCodeBranch /></span> Problem Details</h2>
              <Button
                variant="outline"
                hoverEffect="standard"
                onClick={() => setIsCollapsed(!isCollapsed)}
              >
                {isCollapsed ? 'Show Details' : 'Hide Details'}
                <span className={`${styles.arrow} ${styles.iconRight}`}>{isCollapsed ? <FaChevronLeft /> : <FaChevronRight />}</span>
              </Button>
            </div>
            <div className={`${styles.collapsibleContent} ${isCollapsed ? styles.collapsed : ''}`}>
              <div className={styles.tabNavigation}>
                <button
                  className={`${styles.tab} ${detailTab === 'instructions' ? styles.active : ''}`}
                  onClick={() => setDetailTab('instructions')}
                >
                  Instructions
                </button>
                <button
                  className={`${styles.tab} ${detailTab === 'constraints' ? styles.active : ''}`}
                  onClick={() => setDetailTab('constraints')}
                >
                  Constraints
                </button>
              </div>
              <div className={styles.tabContent}>
                {detailTab === 'instructions' ? (
                  <div className={styles.instructions}>
                    <h3>Instructions</h3>
                    <p>{match?.problems?.[selectedProblem]?.description}</p>
                  </div>
                ) : (
                  <div className={styles.constraints}>
                    <h3>Constraints</h3>
                    <ul>
                      {(match?.problems?.[selectedProblem]?.constraints || '').toString().split('\n').filter(Boolean).map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={styles.tabSection}>
            <div className={styles.sectionHeader}>
              <h2>Test Cases</h2>
              <Button
                variant="outline"
                hoverEffect="standard"
                onClick={() => setIsTestCaseCollapsed(!isTestCaseCollapsed)}
              >
                {isTestCaseCollapsed ? 'Show Test Cases' : 'Hide Test Cases'}
                <span className={`${styles.arrow} ${styles.iconRight}`}>{isTestCaseCollapsed ? <FaChevronLeft /> : <FaChevronRight />}</span>
              </Button>
            </div>
            <div className={`${styles.collapsibleContent} ${isTestCaseCollapsed ? styles.collapsed : ''}`}>
              <div className={styles.testCaseNavigation}>
                {(match?.problems?.[selectedProblem]?.test_cases || []).map((_, index) => {
                  const testCaseResult = submissionResults[match?.problems?.[selectedProblem]?.id]?.[index];
                  const isSuccess = testCaseResult?.status === "Accepted";
                  const isFailed = testCaseResult && isErrorStatus(testCaseResult.status);
                  
                  return (
                    <button
                      key={index}
                      className={`${styles.testCaseButton} ${selectedTestCase === index ? styles.active : ''} ${
                        isSuccess ? styles.success : isFailed ? styles.error : ''
                      }`}
                      onClick={() => setSelectedTestCase(index)}
                    >
                      Test Case {index + 1}
                    </button>
                  );
                })}
              </div>
              <div className={styles.detailContainer}>
                {(match?.problems?.[selectedProblem]?.test_cases || []).length > 0 ? (
                  (match?.problems?.[selectedProblem]?.test_cases || []).map((tc, index) => (
                    <div key={index} style={{ display: selectedTestCase === index ? 'block' : 'none' }}>
                      <div className={styles.detailContent}>
                        <h4><strong>Input:</strong></h4>
                        <p>{tc.input}</p>
                      </div>
                      <hr className={styles.divider} />
                      <div className={styles.outputSection}>
                        <strong>Expected Output:</strong>
                        <p className={styles.preWrap}>{tc.expected_output}</p>
                      </div>
                      <hr className={styles.divider} />
                      <div className={`${styles.outputSection} ${
                        submissionResults[match?.problems?.[selectedProblem]?.id]?.[index]?.status === "Accepted" ? styles.success :
                        isErrorStatus(submissionResults[match?.problems?.[selectedProblem]?.id]?.[index]?.status) ? styles.error : ""
                      }`}>
                        <strong>Your Output:</strong>
                        <p className={styles.preWrap}>
                          {submissionResults[match?.problems?.[selectedProblem]?.id]?.[index]?.stdout || submissionResults[match?.problems?.[selectedProblem]?.id]?.[index]?.stderr || 'No Output'}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p>No test cases available</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Split>

      {showFinishModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <FaTrophy className={styles.modalIcon} />
              <h2>Submit Your Solution</h2>
            </div>
            <div className={styles.modalBody}>
              <p>
                Are you ready to submit your final solution?
              </p>
              <div className={styles.scoreHighlight}>
                Your current score is <span className={styles.scoreValue}>{totalScore}/30</span>
              </div>
              <p>
                After submitting, you will no longer be able to make changes to your solution.
              </p>
            </div>
            <div className={styles.modalActions}>
              <Button
                variant="outline"
                hoverEffect="standard"
                onClick={cancelFinish}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                hoverEffect="shine"
                onClick={() => confirmFinish(false)}
                disabled={isSubmittingSolution}
                loading={isSubmittingSolution}
              >
                {isSubmittingSolution ? "Submitting..." : "Submit"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RankedMatch;