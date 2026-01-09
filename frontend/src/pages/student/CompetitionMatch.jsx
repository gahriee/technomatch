import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Split from "react-split";
import Editor from "@monaco-editor/react";
import Select from "../../components/common/Select";
import Button from "../../components/common/Button";
import ModuleLoader from "../../components/common/ModuleLoader";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import { useAuth } from "../../contexts/AuthContext";
import { apiRequest } from "../../utils/apiRequests";
import { getEcho } from "../../utils/echo";
import axios from "axios";
import styles from "./CompetitionMatch.module.scss";
import { 
  FaPaperPlane, 
  FaTrophy, 
  FaClock, 
  FaStar, 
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

const CompetitionMatch = () => {
  const { id: competitionId } = useParams();
  const navigate = useNavigate();
  const { token, userId, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [competition, setCompetition] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [selectedProblem, setSelectedProblem] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState(null);
  const [ideTheme, setIdeTheme] = useState("dark");
  const [fontFamily, setFontFamily] = useState("Consolas");
  const [fontSize, setFontSize] = useState(14);
  const [code, setCode] = useState({});
  const [submissionResults, setSubmissionResults] = useState({});
  const [selectedTestCase, setSelectedTestCase] = useState(0);
  const [detailTab, setDetailTab] = useState("instructions");
  const [submissionStatus, setSubmissionStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTestCaseLoading, setIsTestCaseLoading] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isTestCaseCollapsed, setIsTestCaseCollapsed] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [remainingTime, setRemainingTime] = useState(null);
  const [hasFinished, setHasFinished] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [competitionResults, setCompetitionResults] = useState(null);
  const [isFinishingCompetition, setIsFinishingCompetition] = useState(false);
  
  const [competitionStatus, setCompetitionStatus] = useState(null);
  const [showCompetitionStatus, setShowCompetitionStatus] = useState(false);
  const [showFullscreenWarning, setShowFullscreenWarning] = useState(false);
  const [fullscreenWarningCountdown, setFullscreenWarningCountdown] = useState(10);
  const [altTabCount, setAltTabCount] = useState(0);
  const [isFullscreenWarningActive, setIsFullscreenWarningActive] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(!document.hidden);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fullscreenWarningTimer = useRef(null);
  const fullscreenMonitorTimer = useRef(null);
  const isProcessingAltTab = useRef(false);
  const lastAltTabTime = useRef(0);
  const lastFullscreenExitTime = useRef(0);
  const lastBlurTime = useRef(0);
  
  const windowSize = useRef({ 
    width: typeof window !== "undefined" ? window.innerWidth : 0,
    height: typeof window !== "undefined" ? window.innerHeight : 0 
  });

  const selectedLanguageOption = useMemo(() => 
    languageOptions.find((lang) => lang.value === selectedLanguage) || languageOptions[0],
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

  // Calculate max score per problem based on room duration and number of problems
  const calculateMaxScorePerProblem = useCallback((roomDuration, problemCount) => {
    const duration = Number(roomDuration);
    const count = Number(problemCount);
    
    if (isNaN(duration) || isNaN(count) || count <= 0 || duration <= 0) {
      return 10; // Default value
    }
    
    return (duration / count).toFixed(1);
  }, []);

  const problemOptions = useMemo(() =>
    competition?.problems?.map((problem, index) => ({
      value: index,
      label: `${problem.title} (${problem.difficulty})`,
    })) || [],
  [competition?.problems]);

  const testCaseOptions = useMemo(() =>
    competition?.problems?.[selectedProblem]?.test_cases?.map((_, index) => ({
      value: index,
      label: `Test Case ${index + 1}`,
    })) || [],
  [competition?.problems, selectedProblem]);

  const totalScore = useMemo(() => {
    // Always use backend data for scoring
    if (competitionStatus?.participants) {
      const currentUserHistory = competitionStatus.participants.find(p => p.user_id === userId);
      if (currentUserHistory?.total_score !== undefined) {
        return currentUserHistory.total_score;
      }
    }
    
    return 0;
  }, [competitionStatus, userId]);

  const maxScore = useMemo(() => {
    return competition?.competition?.total_score || 100;
  }, [competition?.competition?.total_score]);

  const getScoreColorClass = (currentScore, maxScore) => {
    const percentage = (currentScore / maxScore) * 100;
    if (percentage < 25) return 'scoreRed';
    if (percentage < 75) return 'scoreYellow';
    return 'scoreGreen';
  };

  // Get problem score from backend data
  const getProblemScore = useCallback((problemId) => {
    if (competitionStatus?.participants) {
      const currentUserHistory = competitionStatus.participants.find(p => p.user_id === userId);
      if (currentUserHistory?.per_problem_scores) {
        return currentUserHistory.per_problem_scores[problemId.toString()] || 0;
      }
    }
    return 0;
  }, [competitionStatus, userId]);

  // Get problem max score from CompetitionProblem
  const getProblemMaxScore = useCallback((problemId) => {
    const problem = competition?.problems?.find(p => p.id === problemId);
    return problem?.problem_score || 0;
  }, [competition?.problems]);

  // Get test case score from backend data
  const getTestCaseScore = useCallback((problemId, testCaseIndex) => {
    if (competitionStatus?.participants) {
      const currentUserHistory = competitionStatus.participants.find(p => p.user_id === userId);
      if (currentUserHistory?.per_testcase_scores) {
        const problemTestCaseScores = currentUserHistory.per_testcase_scores[problemId.toString()];
        if (problemTestCaseScores && Array.isArray(problemTestCaseScores)) {
          return problemTestCaseScores[testCaseIndex] || 0;
        }
      }
    }
    return 0;
  }, [competitionStatus, userId]);

  // Get test case max score from CompetitionProblem
  const getTestCaseMaxScore = useCallback((problemId) => {
    const problem = competition?.problems?.find(p => p.id === problemId);
    return problem?.testcase_score || 0;
  }, [competition?.problems]);

  const formatTime = useCallback((seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs < 10 ? "0" : ""}${secs}`;
  }, []);

  // Function to fetch current alt-tab count from database
  const fetchAltTabCount = useCallback(async () => {
    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        `/api/student/competitions/${competitionId}/alt-tab-count`,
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
  }, [token, competitionId]);

  const trackAltTab = useCallback(async () => {
    if (hasFinished || isFinishingCompetition || isProcessingAltTab.current || showCompletionModal) return;
    
    const now = Date.now();
    if (now - lastAltTabTime.current < 500) return;
    lastAltTabTime.current = now;
    
    if (isFullscreenWarningActive) return;
    
    isProcessingAltTab.current = true;
    
    setShowFullscreenWarning(true);
    setIsFullscreenWarningActive(true);
    setFullscreenWarningCountdown(10);
    
    // Start countdown
    fullscreenWarningTimer.current = setInterval(() => {
      setFullscreenWarningCountdown((prev) => {
        if (prev <= 1) {
          // Time's up - auto submit
          setShowFullscreenWarning(false);
          setIsFullscreenWarningActive(false);
          isProcessingAltTab.current = false;
          if (fullscreenWarningTimer.current) {
            clearInterval(fullscreenWarningTimer.current);
            fullscreenWarningTimer.current = null;
          }
          confirmFinish(true, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        `/api/student/competitions/${competitionId}/track-alt-tab`,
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
          fullscreenWarningTimer.current = null;
        }
        confirmFinish(true, true);
        return;
      }
      
    } catch (err) {
      console.warn('Alt-tab tracking failed:', err.message);
    }
  }, [hasFinished, isFinishingCompetition, showCompletionModal, token, competitionId, isFullscreenWarningActive]);

  const handleReturnToFullscreen = useCallback(async () => {
    try {
      // Try different fullscreen methods
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (document.documentElement.webkitRequestFullscreen) {
        await document.documentElement.webkitRequestFullscreen();
      } else if (document.documentElement.mozRequestFullScreen) {
        await document.documentElement.mozRequestFullScreen();
      } else if (document.documentElement.msRequestFullscreen) {
        await document.documentElement.msRequestFullscreen();
      } else {
        // Fallback: just focus the window
        window.focus();
      }
    } catch (err) {
      console.error('Failed to enter fullscreen:', err);
    }
  }, []);

  const handleFullscreenExit = useCallback(() => {
    if (hasFinished || isFinishingCompetition) return;
    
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
  }, [hasFinished, isFinishingCompetition, isFullscreenWarningActive, trackAltTab]);

  const handlePageVisibilityChange = useCallback(() => {
    if (hasFinished || isFinishingCompetition) return;
    
    if (!isPageVisible && !isFullscreenWarningActive) {
      trackAltTab();
    } else if (isPageVisible && isFullscreenWarningActive) {
      if (isFullscreen) {
        setShowFullscreenWarning(false);
        setIsFullscreenWarningActive(false);
        setFullscreenWarningCountdown(10);
        if (fullscreenWarningTimer.current) {
          clearInterval(fullscreenWarningTimer.current);
        }
      }
    }
  }, [hasFinished, isFinishingCompetition, isPageVisible, isFullscreen, isFullscreenWarningActive, trackAltTab]);

  const stopFullscreenMonitoring = useCallback(() => {
    if (fullscreenMonitorTimer.current) {
      clearInterval(fullscreenMonitorTimer.current);
      fullscreenMonitorTimer.current = null;
    }
  }, []);

  const checkCompetitionStatus = useCallback(async () => {
    if (hasFinished || !competition) return;

    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        `/api/student/competitions/${competitionId}/status`,
        {},
        'get',
        headers
      );

      if (response?.data) {
        const competitionData = response.data;
        setCompetitionStatus(competitionData);

        // Check if competition has ended
        if (competitionData.status === 'completed' && !hasFinished) {
          setShowCompetitionStatus(true);
          
          // Stop fullscreen monitoring since competition ended
          stopFullscreenMonitoring();
        }
        
        // Scores are now always fetched from backend - no local state needed
        
        // Update submission results with per-testcase scores from backend if available
        const currentUserHistory = competitionData.participants?.find(p => p.user_id === userId);
        if (currentUserHistory?.per_testcase_scores && competition?.problems) {
          const backendTestCaseScores = {};
          competition.problems.forEach(problem => {
            const problemTestCaseScores = currentUserHistory.per_testcase_scores[problem.id.toString()];
            if (problemTestCaseScores && Array.isArray(problemTestCaseScores)) {
              // Convert backend test case scores to frontend format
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
          
          // Update submission results if we have backend data
          if (Object.keys(backendTestCaseScores).length > 0) {
            setSubmissionResults(prevResults => ({
              ...prevResults,
              ...backendTestCaseScores
            }));
          }
        }
      }
    } catch (err) {
      console.error('Error checking competition status:', err);
    }
  }, [hasFinished, competition, token, competitionId, userId, stopFullscreenMonitoring]);

  const isErrorStatus = useCallback((status) => {
    if (!status) return false;
    return status !== "Accepted";
  }, []);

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

        // Fetch competition details and problems
        const competitionResp = await apiRequest(`/api/student/competitions/${competitionId}/problems`, {}, 'get', headers);
        
        const competitionData = competitionResp?.data || competitionResp;

        if (!competitionData?.problems || competitionData.problems.length === 0) {
          throw new Error("No problems available for this competition.");
        }

        setCompetition(competitionData);

        // Set the language from competition data
        if (competitionData.competition?.language_id) {
          setSelectedLanguage(competitionData.competition.language_id);
        }

        // Fetch current alt-tab count from backend to maintain state across page reloads
        await fetchAltTabCount();

        // User profile data should be available from the match data or auth context
        // No need to fetch separately

        // Initialize code for each problem
        const initialCode = {};
        const languageId = competitionData.competition?.language_id || languageOptions[0].value;
        competitionData.problems.forEach((problem) => {
          const savedCode = localStorage.getItem(
            `competition-code-${competitionId}-${problem.id}-${languageId}`
          );
          initialCode[problem.id] = savedCode || problem.templates?.[languageId] || 
            languageOptions.find((lang) => lang.value === languageId)?.comment || '';
        });
        setCode(initialCode);

        if (competitionData.submissions) {
          setSubmissionResults(
            competitionData.submissions.reduce(
              (acc, sub) => ({
                ...acc,
                [sub.problem_id]: sub.test_case_results,
              }),
              {}
            )
          );
        }

        setLoading(false);
      } catch (err) {
        
        if (err.status === 401) {
          logout();
          navigate("/login");
          return;
        }
        
        if (err.status === 410) {
          setHasFinished(true);
          navigate("/dashboard");
          return;
        } else if (err.status === 400 && 
          (err.message?.includes("not active") ||
           err.message?.includes("not started") ||
           err.message?.includes("ended"))) {
          navigate("/dashboard");
          return;
        } else {
          setError(err.message || "Failed to load match data.");
        }
        
        setLoading(false);
      }
    };

    const updateWindowSize = () => {
      windowSize.current = {
        width: typeof window !== "undefined" ? window.innerWidth : 0,
        height: typeof window !== "undefined" ? window.innerHeight : 0,
      };
    };

    fetchData();
    updateWindowSize();
    window.addEventListener("resize", updateWindowSize);
    return () => window.removeEventListener("resize", updateWindowSize);
  }, [competitionId, token, userId, navigate, logout, selectedLanguage]);

  useEffect(() => {
    if (!competition?.competition?.ended_at || hasFinished) {
      return;
    }

    const endTime = new Date(competition.competition.ended_at + '+08:00').getTime();
    const currentTime = Date.now();
    const timeDifference = endTime - currentTime;
    const isEndTimeTooFarInFuture = timeDifference > (24 * 60 * 60 * 1000);
    const isCompetitionEnded = timeDifference < 0;

    if (isEndTimeTooFarInFuture) {
      const durationInSeconds = competition.competition.duration * 60;
      setRemainingTime(durationInSeconds);
      
      const updateTimer = () => {
        setRemainingTime(prev => {
          const newTime = Math.max(0, prev - 1);
          if (newTime === 0 && !hasFinished) {
            confirmFinish(true);
          }
          return newTime;
        });
      };

      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    }

    if (isCompetitionEnded) {
      setRemainingTime(0);
      confirmFinish(true);
      return;
    }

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
  }, [competition, hasFinished]);

  // Fullscreen detection effect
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

  // Page visibility and focus tracking effect
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(!document.hidden);
    };

    const handleBlur = () => {
      setIsPageVisible(false);
      
      const now = Date.now();
      if (now - lastBlurTime.current < 300) return;
      lastBlurTime.current = now;
      
      if (!hasFinished && !isFinishingCompetition && isFullscreen && !isFullscreenWarningActive) {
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
  }, [hasFinished, isFinishingCompetition, isFullscreen, isFullscreenWarningActive, handleFullscreenExit]);

  // Alt-tab detection effect
  useEffect(() => {
    if (hasFinished || isFinishingCompetition) return;

    const handleKeyDown = (event) => {
      // Detect Alt+Tab combination
      if (event.key === 'Tab' && event.altKey && isFullscreen && !isFullscreenWarningActive) {
        event.preventDefault();
        handleFullscreenExit();
      }
    };

    const startDelay = setTimeout(() => {
      if (!isFullscreen && !isFullscreenWarningActive && !isFinishingCompetition) {
        trackAltTab();
      }
    }, 500);

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(startDelay);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [hasFinished, isFinishingCompetition, isFullscreen, isFullscreenWarningActive, trackAltTab, handleFullscreenExit]);

  // Fullscreen change detection effect
  useEffect(() => {
    if (hasFinished || isFinishingCompetition) return;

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
      
      if (!isInFullscreen) {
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
  }, [hasFinished, isFinishingCompetition, handleFullscreenExit]);

  // Page visibility change effect
  useEffect(() => {
    if (hasFinished || isFinishingCompetition) return;

    handlePageVisibilityChange();
  }, [hasFinished, isFinishingCompetition, isPageVisible, handlePageVisibilityChange]);

  // Fullscreen warning state effect
  useEffect(() => {
    if (hasFinished || isFinishingCompetition || !isFullscreenWarningActive) return;

    const isInFullscreen = !!(
      document.fullscreenElement || 
      document.webkitFullscreenElement || 
      document.mozFullScreenElement || 
      document.msFullscreenElement
    );
    
    if (isFullscreen) {
      setShowFullscreenWarning(false);
      setIsFullscreenWarningActive(false);
      setFullscreenWarningCountdown(10);
      isProcessingAltTab.current = false;
      if (fullscreenWarningTimer.current) {
        clearInterval(fullscreenWarningTimer.current);
      }
    }
  }, [hasFinished, isFinishingCompetition, isFullscreen, isFullscreenWarningActive]);

  useEffect(() => {
    if (hasFinished || !competition) return;

    const competitionStatusInterval = setInterval(checkCompetitionStatus, 3000);
    checkCompetitionStatus();

    return () => {
      clearInterval(competitionStatusInterval);
    };
  }, [hasFinished, competition, checkCompetitionStatus]);

  useEffect(() => {
    if (hasFinished || !competition || !token) return;

    const echo = getEcho(token);
    if (!echo) return;

    const channel = echo.channel(`competition.${competition.id}`);
    
    channel.listen('.score-updated', (data) => {
      checkCompetitionStatus();
    });

    return () => {};
  }, [hasFinished, competition, token, checkCompetitionStatus]);

  const handleProblemChange = useCallback((e) => {
    const index = typeof e === "object" && e?.target ? e.target.value : e;
    setSelectedProblem(Number(index));
    setSelectedTestCase(0);
    setSubmissionStatus(null);
  }, []);


  const handleCodeChange = useCallback((newCode) => {
    const currentProblem = competition?.problems?.[selectedProblem];
    if (currentProblem && selectedLanguage) {
      setCode(prev => ({
        ...prev,
        [currentProblem.id]: newCode
      }));
      localStorage.setItem(
        `competition-code-${competitionId}-${currentProblem.id}-${selectedLanguage}`,
        newCode
      );
    }
  }, [competition?.problems, selectedProblem, competitionId, selectedLanguage]);

  const JUDGE0_API_URL = "https://judge0-ce.p.rapidapi.com/submissions";
  const JUDGE0_API_HOST = "judge0-ce.p.rapidapi.com";
  const JUDGE0_API_KEY = import.meta.env.VITE_JUDGE0_API_KEY;


  const handleSubmit = useCallback(async () => {
    if (!competition?.problems?.[selectedProblem] || !selectedLanguage) return;
    setIsSubmitting(true);
    setIsTestCaseLoading(true);
    
    try {
      // Run code execution directly for all test cases
      const testCases = competition.problems[selectedProblem].test_cases || [];
      if (!testCases.length) throw new Error("No test cases available for this problem.");

      const results = [];
      for (const testCase of testCases) {
        const stdin = testCase.input || "";
        const expectedOutput = testCase.expected_output || "";
        const driverCode = code[competition.problems[selectedProblem].id]?.trim() || "";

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
        for (let i = 0; i < 10; i++) {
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

        if (!result) throw new Error("Code execution timed out. Please try again or simplify your code.");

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

      const headers = { headers: { Authorization: `Bearer ${token}` } };
      const response = await apiRequest(
        `/api/student/competitions/${competitionId}/submissions`,
        {
          competition_id: competitionId,
          problem_id: competition.problems[selectedProblem].id,
          language_id: selectedLanguage,
          source_code: code[competition.problems[selectedProblem].id],
          test_case_results: testCaseResults,
        },
        'post',
        headers
      );

      setSubmissionStatus(allAccepted ? "accepted" : "rejected");
      
      // Score will be updated via competition status check
      
      // Update submission results with full test case results (preserving stdout, stderr, etc.)
      setSubmissionResults((prev) => ({
        ...prev,
        [competition.problems[selectedProblem].id]: results
      }));

      
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || "Failed to submit your solution. Please try again.";
      setSubmissionStatus("rejected");
      
      // Create a formatted error message for better UX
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
        [competition.problems[selectedProblem].id]: [formattedError],
      }));
      
      if (err.status === 401) {
        logout();
        navigate("/login");
      }
    } finally {
      setIsSubmitting(false);
      setIsTestCaseLoading(false);
    }
  }, [code, competition?.problems, selectedProblem, selectedLanguage, competitionId, token, logout, navigate]);

  const handleFinish = useCallback(() => {
    setShowFinishModal(true);
  }, []);

  const confirmFinish = useCallback(async (isAutoFinish = false, isAltTabLimit = false) => {
    if (hasFinished || isFinishingCompetition) return;
    
    setIsFinishingCompetition(true);
    
    // Close fullscreen warning modal if it's open
    setShowFullscreenWarning(false);
    setIsFullscreenWarningActive(false);
    if (fullscreenWarningTimer.current) {
      clearInterval(fullscreenWarningTimer.current);
      fullscreenWarningTimer.current = null;
    }

    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      // Get current alt-tab count from database
      const currentAltTabCount = await fetchAltTabCount();
      
      const response = await apiRequest(
        `/api/student/competitions/${competitionId}/finish`,
        {
          alt_tab_count: currentAltTabCount,
          is_alt_tab_limit: isAltTabLimit
        },
        'post',
        headers
      );
      
      // Set competition results and show completion modal
      setCompetitionResults({
        totalScore: response?.data?.total_score || response?.total_score || totalScore,
        isTimeout: isAutoFinish,
        competitionEnded: response?.data?.competition_ended || response?.competition_ended || false,
        isAltTabLimit: isAltTabLimit
      });
      
      setHasFinished(true);
      setTimeout(() => setShowCompletionModal(true), 200);
      
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || "There was a problem submitting your solution. Your progress might still be saved.";
      
      // If the error indicates the match is already finished, treat it as success
      if (err.status === 400 && 
        (err.message?.includes("not active") ||
         err.message?.includes("ended"))) {
        
        setHasFinished(true);
        setCompetitionResults({
          totalScore: totalScore,
          isTimeout: isAutoFinish,
          competitionEnded: true
        });
        
        setTimeout(() => setShowCompletionModal(true), 200);
      } else {
        setError(errorMessage);
        
        if (err.status === 401) {
          logout();
          navigate("/competitive");
        }
      }
    } finally {
      setIsFinishingCompetition(false);
      if (!isAutoFinish) {
        setShowFinishModal(false);
      }
    }
  }, [hasFinished, isFinishingCompetition, token, competitionId, totalScore, logout, navigate, fetchAltTabCount]);

  const cancelFinish = useCallback(() => {
    setShowFinishModal(false);
  }, []);

  const handleCloseCompletionModal = useCallback(() => {
    setShowCompletionModal(false);
    navigate(`/competitions/${competitionId}`);
  }, [navigate, competitionId]);

  useEffect(() => {
    if (showCompletionModal) {
      const redirectTimer = setTimeout(() => {
        handleCloseCompletionModal();
      }, 5000);

      return () => clearTimeout(redirectTimer);
    }
  }, [showCompletionModal, handleCloseCompletionModal]);

  const handleGoToCompetitionDetails = useCallback(() => {
    setShowCompetitionStatus(false);
    navigate(`/competitions/${competitionId}`);
  }, [navigate, competitionId]);

  useEffect(() => {
    if (showCompetitionStatus) {
      const redirectTimer = setTimeout(() => {
        handleGoToCompetitionDetails();
      }, 5000);

      return () => clearTimeout(redirectTimer);
    }
  }, [showCompetitionStatus, handleGoToCompetitionDetails]);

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
    
    // Normal test case output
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

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorContent}>
          <div className={styles.errorIcon}>
            <FaExclamationTriangle />
          </div>
          <h2>Something went wrong</h2>
          <p>{error}</p>
          <p className={styles.redirectInfo}>
            You will be automatically redirected in a few seconds...
          </p>
        </div>
      </div>
    );
  }
  
  if (!competition || !competition.problems?.length) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorContent}>
          <div className={styles.errorIcon}>
            <FaExclamationTriangle />
          </div>
          <h2>No Problems Found</h2>
          <p>No problems are available for this competition. This might happen if the competition is not properly configured.</p>
          <p className={styles.redirectInfo}>
            You will be automatically redirected in a few seconds...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      
      {showCompletionModal && competitionResults && (
        <div className={styles.successModal}>
          <div className={styles.modalContent}>
            <div className={styles.successIcon}>
              <FaTrophy size={40} />
            </div>
            <h2>
              {competitionResults.isTimeout ? "Time's Up!" : 
               competitionResults.isAltTabLimit ? "Auto-Submitted!" : 
               "Solution Submitted!"}
            </h2>
            <p>
              Your final score: <span className={styles.highlight}>{competitionResults.totalScore}/{maxScore}</span>
            </p>
            {competitionResults.isAltTabLimit && (
              <p className={styles.altTabNote}>
                Your work was automatically submitted due to multiple fullscreen violations.
              </p>
            )}
            {competitionResults.competitionEnded && (
              <p className={styles.matchEndedNote}>
                The competition has ended for all participants.
              </p>
            )}
            {!competitionResults.competitionEnded && !competitionResults.isAltTabLimit && (
              <p className={styles.continueNote}>
                Other participants are still working. You can wait for the competition to end.
              </p>
            )}
            <p className={styles.redirectInfo}>
              You will be automatically redirected to competition details in a few seconds...
            </p>
          </div>
        </div>
      )}

      {/* Competition Status Modal */}
      {showCompetitionStatus && competitionStatus && (
        <div className={styles.lobbyStatusModal}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <FaTrophy className={styles.modalIcon} />
              <h2>Competition Status</h2>
            </div>
            <div className={styles.modalBody}>
              <p>The competition has ended. You can view the final results.</p>
              
              <div className={styles.playersStatus}>
                <h3>Final Scores</h3>
                {competitionStatus.participants?.map((participant, index) => (
                  <div key={participant.user_id} className={styles.playerStatus}>
                    <div className={styles.playerInfo}>
                      <div className={styles.playerAvatar}>
                        {participant.avatar ? (
                          <img src={participant.avatar} alt={participant.username} />
                        ) : (
                          <div className={styles.avatarPlaceholder}>
                            {participant.username?.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className={styles.playerDetails}>
                        <div className={styles.playerName}>{participant.username}</div>
                        <div className={styles.playerRank} style={{ color: participant.rank_color }}>
                          {participant.rank_title}
                        </div>
                      </div>
                    </div>
                    <div className={styles.playerScore}>
                      <div className={styles.scoreValue}>{participant.total_score || 0}</div>
                      <div className={styles.scoreLabel}>points</div>
                      {participant.finished_at && (
                        <div className={styles.finishedBadge}>
                          <FaTrophy /> Finished
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.modalActions}>
              <Button
                variant="outline"
                hoverEffect="standard"
                onClick={handleGoToCompetitionDetails}
              >
                View Competition Details
              </Button>
            </div>
            <p className={styles.redirectInfo}>
              You will be automatically redirected to the competition details...
            </p>
          </div>
        </div>
      )}

      {/* Fullscreen Warning Modal */}
      <ConfirmationModal
        isOpen={showFullscreenWarning && !showCompletionModal}
        title="Return to Fullscreen"
        icon={<FaExclamationTriangle />}
        confirmText="Return to Fullscreen"
        cancelText="Submit Now"
        onConfirm={handleReturnToFullscreen}
        onCancel={() => confirmFinish(true, true)}
        isLoading={false}
      >
        {altTabCount < 5 ? (
          <>
            <p>You've left fullscreen mode. Please return to fullscreen to continue the match.</p>
            
            {/* Timer Display */}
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
            
            {/* Timer Display */}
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
        <h1>Competition Match</h1>
        <div className={styles.matchInfo}>
          <div className={styles.score}>
            <FaStar /> <span>{totalScore}/{maxScore}</span>
          </div>
          {remainingTime !== null && (
            <div className={`${styles.timer} ${remainingTime <= 300 ? styles.timerWarning : ''}`}>
              <FaClock /> {formatTime(remainingTime)}
            </div>
          )}
        </div>
      </div>

      <Split className={styles.split} sizes={[60, 40]} minSize={200} gutterSize={5} direction="horizontal">
        <div className={styles.leftPanel}>
          <div className={styles.problemNavigation}>
            {competition?.problems?.map((problem, index) => (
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
                  {getProblemScore(problem.id)}/{getProblemMaxScore(problem.id)}
                </span>
              </button>
            ))}
          </div>

          <div className={styles.editorSettingsContainer}>
            <div>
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
              value={code[competition?.problems?.[selectedProblem]?.id] || ""}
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
                    <p>{competition?.problems?.[selectedProblem]?.description}</p>
                  </div>
                ) : (
                  <div className={styles.constraints}>
                    <h3>Constraints</h3>
                    <ul>
                      {(competition?.problems?.[selectedProblem]?.constraints || '').toString().split('\n').filter(Boolean).map((c, i) => (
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
                {(competition?.problems?.[selectedProblem]?.test_cases || []).map((_, index) => {
                  const testCaseResult = submissionResults[competition?.problems?.[selectedProblem]?.id]?.[index];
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
                {(competition?.problems?.[selectedProblem]?.test_cases || []).length > 0 ? (
                  (competition?.problems?.[selectedProblem]?.test_cases || []).map((tc, index) => (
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
                      <div className={styles.testCaseScoreSection}>
                        <strong>Test Case Score:</strong>
                        <span className={styles.testCaseScoreValue}>
                          {getTestCaseScore(competition?.problems?.[selectedProblem]?.id, index)}/{getTestCaseMaxScore(competition?.problems?.[selectedProblem]?.id)}
                        </span>
                      </div>
                      <hr className={styles.divider} />
                      <div className={`${styles.outputSection} ${
                        submissionResults[competition?.problems?.[selectedProblem]?.id]?.[index]?.status === "Accepted" ? styles.success :
                        isErrorStatus(submissionResults[competition?.problems?.[selectedProblem]?.id]?.[index]?.status) ? styles.error : ""
                      }`}>
                        <strong>Your Output:</strong>
                        <p className={styles.preWrap}>
                          {submissionResults[competition?.problems?.[selectedProblem]?.id]?.[index]?.stdout || submissionResults[competition?.problems?.[selectedProblem]?.id]?.[index]?.stderr || 'No Output'}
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

      {/* Finish match confirmation modal */}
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
                Your current score is <span className={`${styles.scoreValue} ${styles[getScoreColorClass(totalScore, maxScore)]}`}>{totalScore}/{maxScore}</span>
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
              >
                Submit
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetitionMatch;
