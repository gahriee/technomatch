import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Split from "react-split";
import Editor from "@monaco-editor/react";
import Confetti from "react-confetti";
import Select from "../../components/common/Select";
import Button from "../../components/common/Button";
import ModuleLoader from "../../components/common/ModuleLoader";
import { useAuth } from "../../contexts/AuthContext";
import { apiRequest } from "../../utils/apiRequests";
import axios from "axios";
import styles from "./ProgressiveGame.module.scss";
import { FaPaperPlane, FaSave, FaChevronLeft, FaChevronRight, FaCodeBranch, FaTrophy, FaTimesCircle } from "react-icons/fa";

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

const ProgressiveGame = () => {
  const { token, userId, logout } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [problem, setProblem] = useState(null);
  const [ideTheme, setIdeTheme] = useState("dark");
  const [selectedLanguage, setSelectedLanguage] = useState(languageOptions[0].value);
  const [fontFamily, setFontFamily] = useState("Consolas");
  const [fontSize, setFontSize] = useState(14);
  const [code, setCode] = useState(languageOptions[0].comment);
  const [submissionResult, setSubmissionResult] = useState([]);
  const [selectedTestCase, setSelectedTestCase] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [detailTab, setDetailTab] = useState("instructions");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isTestCaseCollapsed, setIsTestCaseCollapsed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showFailureModal, setShowFailureModal] = useState(false);

  const selectedLanguageOption = useMemo(() => 
    languageOptions.find((lang) => lang.value === selectedLanguage),
  [selectedLanguage]);

  const isErrorStatus = useCallback((status) => {
    return status && status !== "Accepted";
  }, []);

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

  useEffect(() => {
    const init = async () => {
      if (!token || !userId) {
        setError("Please log in to access this module.");
        setLoading(false);
        navigate("/login");
        return;
      }

      try {
        const headers = { headers: { Authorization: `Bearer ${token}` } };

        const problemResp = await apiRequest(`/api/student/game/problems/${id}`, {}, 'get', headers);
        const probData = problemResp?.data || problemResp;
        setProblem(probData);

        const latestResp = await apiRequest(`/api/student/game/submissions/latest/${id}`, {}, 'get', headers);
        if (latestResp && (latestResp.source_code || latestResp.language_id)) {
          setCode(latestResp.source_code || code);
          if (latestResp.language_id) setSelectedLanguage(latestResp.language_id);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate("/login");
          return;
        }
        setError(err.message || "Failed to load game data");
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [token, userId, logout, id, navigate, code]);

  const handleLanguageChange = useCallback((e) => {
    const value = typeof e === "object" && e?.target ? e.target.value : e;
    setSelectedLanguage(value);
    const option = languageOptions.find((opt) => opt.value === value);
    setCode(option?.comment || "");
  }, []);

  const JUDGE0_API_URL = "https://judge0-ce.p.rapidapi.com/submissions";
  const JUDGE0_API_HOST = "judge0-ce.p.rapidapi.com";
  const JUDGE0_API_KEY = import.meta.env.VITE_JUDGE0_API_KEY;

  const runCode = useCallback(async (runAll = false) => {
    if (!problem) return [];
    setIsRunning(true);
    try {
      const tests = problem.test_cases || [];
      if (!tests.length) throw new Error("No test cases available");

      const results = [];
      const testCasesToRun = runAll ? tests : [tests[selectedTestCase] || tests[0]];

      for (const testCase of testCasesToRun) {
        const stdin = testCase.input || "";
        const expectedOutput = testCase.output || "";
        const driverCode = code.trim();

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
          await new Promise((resolve) => setTimeout(resolve, 1500));
          const statusResponse = await axios.get(`${JUDGE0_API_URL}/${submissionToken}`, {
            headers: {
              "X-RapidAPI-Key": JUDGE0_API_KEY,
              "X-RapidAPI-Host": JUDGE0_API_HOST,
            },
            params: {
              base64_encoded: false,
              fields: "stdout,stderr,status,time,memory",
            },
          });

          const status = statusResponse.data.status.id;
          if (status === 3 || status > 3) {
            result = statusResponse.data;
            break;
          }
        }

        if (!result) throw new Error("Processing timed out");

        const resultData = {
          status: result.status.description,
          stdout: result.stdout || "",
          stderr: result.stderr || "",
          time: result.time,
          memory: result.memory,
          testCaseInput: stdin,
          testCaseExpected: expectedOutput,
        };
        
        results.push(resultData);
      }

      setSubmissionResult(results);
      return results;
    } catch (err) {
      const errorResult = {
        status: "error",
        message: err.message,
      };
      setSubmissionResult([errorResult]);
      setError(err.message);
      return [];
    } finally {
      setIsRunning(false);
    }
  }, [code, problem, selectedLanguage, selectedTestCase]);

  const handleSubmit = useCallback(async () => {
    if (!problem) return;
    setIsSubmitting(true);
    try {
      const results = await runCode(true);
      if (!results.length) return;

      const allAccepted = results.every((r) => r.status === "Accepted");

      const headers = { headers: { Authorization: `Bearer ${token}` } };
      await apiRequest('/api/student/game/submissions', {
        problem_id: Number(id),
        language_id: selectedLanguage,
        source_code: code,
        status: allAccepted ? 'Accepted' : 'Rejected',
        stdout: results.map((r) => r.stdout).join("\n"),
        stderr: results.map((r) => r.stderr || "").join("\n"),
        execution_time: Math.max(...results.map((r) => parseFloat(r.time) || 0)),
        memory_used: Math.max(...results.map((r) => r.memory || 0)),
      }, 'post', headers);
      
      if (allAccepted) {
        setShowConfetti(true);
        setShowSuccessModal(true);
        setTimeout(() => setShowConfetti(false), 5000);
      } else {
        setShowFailureModal(true);
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/login');
      } else {
        setError(err.message || 'Submit failed');
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [code, id, navigate, logout, problem, runCode, selectedLanguage, token]);

  const handleSave = useCallback(async () => {
    if (!problem) return;
    setIsSaving(true);
    try {
      const headers = { headers: { Authorization: `Bearer ${token}` } };
      await apiRequest('/api/student/game/submissions', {
        problem_id: Number(id),
        language_id: selectedLanguage,
        source_code: code,
        status: 'Saved',
      }, 'post', headers);
      
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/login');
      } else {
        setError(err.message || 'Save failed');
      }
    } finally {
      setIsSaving(false);
    }
  }, [code, id, navigate, logout, problem, selectedLanguage, token]);

  const handleCloseSuccessModal = useCallback(() => {
    setShowSuccessModal(false);
    setShowConfetti(false);
    navigate('/progressive');
  }, [navigate]);

  const handleCloseFailureModal = useCallback(() => {
    setShowFailureModal(false);
  }, []);

  const getTestCaseStatusClass = (index) => {
    const result = submissionResult[index];
    if (!result) return "";
    return result.status === "Accepted" ? styles.passed : styles.failed;
  };

  if (loading) {
    return <ModuleLoader title="Loading Game" message="Preparing the coding environment..." />;
  }

  if (error) {
    return <div className={styles.errorMessage}>Error: {error}</div>;
  }

  return (
    <div className={styles.container}>
      {showConfetti && (
        <Confetti
          width={window.innerWidth}
          height={window.innerHeight}
          recycle={false}
          numberOfPieces={200}
          gravity={0.3}
        />
      )}

      {showSuccessModal && (
        <div className={styles.successModal}>
          <div className={styles.modalContent}>
            <div className={styles.successIcon}>
              <FaTrophy size={40} />
            </div>
            <h2>Success!</h2>
            <p>
              Congratulations! Your solution was accepted and you solved the problem successfully!
            </p>
            <button
              className={styles.modalButton}
              onClick={handleCloseSuccessModal}
            >
              Back to Challenges
            </button>
          </div>
        </div>
      )}

      {showFailureModal && (
        <div className={styles.failureModal}>
          <div className={styles.modalContent}>
            <div className={styles.failureIcon}>
              <FaTimesCircle size={40} />
            </div>
            <h2>Not Quite There</h2>
            <p>
              Some test cases failed. Please review your code, check the test case outputs, and try again!
            </p>
            <button
              className={styles.modalButton}
              onClick={handleCloseFailureModal}
            >
              Keep Trying
            </button>
          </div>
        </div>
      )}

      <div className={styles.topBar}>
        <button className={styles.backButton} onClick={() => navigate('/progressive')}>
          <span className={styles.icon}><FaChevronLeft /></span> Back to Challenges
        </button>
        <h1>{problem?.title || 'Progressive Game'}</h1>
        <div
          className={styles.difficultyBadge}
          data-difficulty={(problem?.difficulty || 'medium').toLowerCase()}
        >
          {problem?.difficulty || 'Medium'}
        </div>
      </div>
      <Split 
        className={styles.split} 
        sizes={[60, 40]} 
        minSize={200} 
        gutterSize={5} 
        direction="horizontal"
      >
        <div className={styles.leftPanel}>
          <div className={styles.editorSettingsContainer}>
            <div>
              <Select
                id="language-dup"
                options={languageOptions}
                value={selectedLanguage}
                onChange={handleLanguageChange}
                placeholder="Language"
                floatingLabel
              />
              <Select
                id="font-family-dup"
                options={fontFamilyOptions}
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                placeholder="Font Family"
                floatingLabel
              />
              <Select
                id="font-size-dup"
                options={fontSizeOptions}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                placeholder="Font Size"
                floatingLabel
              />
              <Select
                id="theme-dup"
                options={themeOptions}
                value={ideTheme}
                onChange={(e) => setIdeTheme(e.target.value)}
                placeholder="Theme"
                floatingLabel
              />
            </div>
            <div>
              <Button onClick={handleSave} variant="outline-info" hoverEffect="standard" disabled={isSaving}>
                <span className={styles.icon}><FaSave /></span> {isSaving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </div>
          <div className={styles.editorContainer}>
            <Editor
              height="100%"
              language={selectedLanguageOption.monaco}
              theme={monacoTheme}
              value={code}
              onChange={(val) => setCode(val)}
              options={editorOptions}
            />
          </div>
          <div className={styles.buttonContainer}>
            <Button variant="primary" hoverEffect="shine" onClick={handleSubmit} disabled={isRunning || isSubmitting}>
              <span className={styles.icon}><FaPaperPlane /></span> {isSubmitting ? 'Submitting...' : 'Submit'}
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
                    <p>{problem?.description}</p>
                  </div>
                ) : (
                  <div className={styles.constraints}>
                    <h3>Constraints</h3>
                    <ul>
                      {(problem?.constraints || '').toString().split('\n').filter(Boolean).map((c, i) => (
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
                {(problem?.test_cases || []).map((_, index) => (
                  <button
                    key={index}
                    className={`${styles.testCaseButton} ${selectedTestCase === index ? styles.active : ''} ${getTestCaseStatusClass(index)}`}
                    onClick={() => setSelectedTestCase(index)}
                  >
                    Test Case {index + 1}
                  </button>
                ))}
              </div>
              <div className={styles.detailContainer}>
                {(problem?.test_cases || []).length > 0 ? (
                  (problem?.test_cases || []).map((tc, index) => (
                    <div key={index} style={{ display: selectedTestCase === index ? 'block' : 'none' }}>
                      <div className={styles.detailContent}>
                        <h4><strong>Input:</strong></h4>
                        <p>{tc.input}</p>
                      </div>
                      <hr className={styles.divider} />
                      <div className={styles.outputSection}>
                        <strong>Expected Output:</strong>
                        <p className={styles.preWrap}>{tc.output}</p>
                      </div>
                      <hr className={styles.divider} />
                      <div className={`${styles.outputSection} ${
                        submissionResult[selectedTestCase]?.status === "Accepted" ? styles.success :
                        isErrorStatus(submissionResult[selectedTestCase]?.status) ? styles.error : ""
                      }`}>
                        <strong>Your Output:</strong>
                        <p className={styles.preWrap}>
                          {submissionResult[selectedTestCase]?.stdout || submissionResult[selectedTestCase]?.stderr || 'No Output'}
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
    </div>
  );
};

export default ProgressiveGame;