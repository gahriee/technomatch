import React, { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import styles from "./UpdateProblem.module.scss";
import Input from "../../components/common/Input";
import Textarea from "../../components/common/Textarea";
import Select from "../../components/common/Select";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import Checkbox from "../../components/common/Checkbox";
import { apiRequest } from "../../utils/apiRequests";
import { FaArrowLeft, FaTags, FaPlus, FaCode, FaTrash } from "react-icons/fa";

const DEFAULT_ERROR_STATE = {
  title: "",
  description: "",
  difficulty: "",
  constraints: "",
  tags: "",
  testCases: "",
  general: "",
};

const DIFFICULTY_OPTIONS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

const UpdateProblem = () => {
  const navigate = useNavigate();
  const { addNotification } = useOutletContext();
  const { id } = useParams();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [constraintsInput, setConstraintsInput] = useState("");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [testCases, setTestCases] = useState([
    { input: "", output: "", isHidden: false }
  ]);
  const tagInputRef = useRef(null);

  const [error, setError] = useState(DEFAULT_ERROR_STATE);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const parseConstraints = useCallback((raw) => {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [String(parsed)];
    } catch (_) {
      return raw
        .split("\n")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    }
  }, []);

  const formatConstraints = useCallback((constraints) => {
    if (!constraints || constraints.length === 0) return "";
    if (Array.isArray(constraints)) {
      return constraints.join("\n");
    }
    return String(constraints);
  }, []);

  const fetchProblem = useCallback(async () => {
    try {
      setInitialLoading(true);
      const token = localStorage.getItem("token");
      const response = await apiRequest(
        `/api/professor/problems/${id}`,
        {},
        "get",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.status === "success" && response.data) {
        const problem = response.data;
        
        setTitle(problem.title || "");
        setDescription(problem.description || "");
        setDifficulty(problem.difficulty || "");
        setConstraintsInput(formatConstraints(problem.constraints));
        setTags(problem.tags || []);
        
        const testCasesData = problem.test_cases || problem.testCases;
        
        const mappedTestCases = testCasesData && testCasesData.length > 0
          ? testCasesData.map(tc => ({
              input: tc.input || "",
              output: tc.output || "",
              isHidden: tc.is_hidden || false
            }))
          : [{ input: "", output: "", isHidden: false }];
          
        setTestCases(mappedTestCases);
      }
    } catch (err) {
      addNotification("error", "Failed to load problem data");
      navigate("/problems");
    } finally {
      setInitialLoading(false);
    }
  }, [id, navigate, formatConstraints, addNotification]);

  useEffect(() => {
    if (id) {
      fetchProblem();
    }
  }, [id, fetchProblem]);

  const validateForm = useCallback(() => {
    const newErr = { ...DEFAULT_ERROR_STATE };
    let ok = true;
    if (!title.trim()) {
      newErr.title = "Title is required";
      ok = false;
    }
    if (!description.trim()) {
      newErr.description = "Description is required";
      ok = false;
    }
    if (!difficulty) {
      newErr.difficulty = "Difficulty is required";
      ok = false;
    }
    if (testCases.length === 0 || testCases.some(tc => !tc.input.trim() || !tc.output.trim())) {
      newErr.testCases = "At least one test case with input and output is required";
      ok = false;
    }
    setError(newErr);
    return ok;
  }, [title, description, difficulty, testCases]);

  const addTag = useCallback(() => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
    }
    setTagInput("");
    tagInputRef.current?.focus();
  }, [tagInput, tags]);

  const removeTag = useCallback((t) => {
    setTags((prev) => prev.filter((x) => x !== t));
  }, []);

  const handleTagKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" && tagInput.trim()) {
        e.preventDefault();
        addTag();
      } else if (e.key === "Backspace" && tagInput === "" && tags.length > 0) {
        removeTag(tags[tags.length - 1]);
      }
    },
    [tagInput, tags, addTag, removeTag]
  );

  const addTestCase = useCallback(() => {
    setTestCases(prev => [...prev, { input: "", output: "", isHidden: false }]);
  }, []);

  const removeTestCase = useCallback((index) => {
    if (testCases.length > 1) {
      setTestCases(prev => prev.filter((_, i) => i !== index));
    }
  }, [testCases.length]);

  const updateTestCase = useCallback((index, field, value) => {
    setTestCases(prev => prev.map((tc, i) => 
      i === index ? { ...tc, [field]: value } : tc
    ));
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setError(DEFAULT_ERROR_STATE);

      if (!validateForm()) {
        setError((prev) => ({ ...prev, general: "Please fix the validation errors below." }));
        return;
      }

      const payload = {
        title: title.trim(),
        description: description.trim(),
        difficulty,
        constraints: parseConstraints(constraintsInput),
        tags,
        testCases: testCases.map(tc => ({
          input: tc.input.trim(),
          output: tc.output.trim(),
          isHidden: tc.isHidden
        })),
        status: "active",
      };

      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        await apiRequest(
          `/api/professor/problems/${id}`,
          payload,
          "put",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        addNotification("success", "Problem updated successfully!");
        navigate("/problems");
      } catch (err) {
        if (err.type === "validation") {
          const v = err.errors || {};
          setError((prev) => ({
            ...prev,
            title: v.title || "",
            description: v.description || "",
            difficulty: v.difficulty || "",
            constraints: v.constraints || "",
            tags: v.tags || "",
            testCases: v.testCases || "",
            general: err.message || "Please fix the errors in the form.",
          }));
          addNotification("error", "Please fix the errors in the form.");
        } else {
          setError((prev) => ({ ...prev, general: err.message || "Something went wrong." }));
          addNotification("error", err.message || "Something went wrong.");
        }
      } finally {
        setLoading(false);
      }
    },
    [validateForm, title, description, difficulty, constraintsInput, tags, testCases, parseConstraints, navigate, id, addNotification]
  );

  if (initialLoading) {
    return (
      <div className={styles.loadingContainer}>
        <Spinner size="large" />
        <p>Loading problem data...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.headerContainer}>
        <h2>Update Problem</h2>
        <Button
          variant="outline"
          size="md"
          onClick={() => navigate("/problems")}
          hoverEffect="shine"
        >
          <FaArrowLeft /> Back to List
        </Button>
      </div>

      {loading && (
        <div className={styles.loadingOverlay}>
          <Spinner size="large" />
          <p>Updating problem...</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.formContainer}>
        {error.general && (
          <div className={styles.errorBanner}>
            <p>{error.general}</p>
          </div>
        )}

        <div className={styles.formSection}>
          <div className={styles.sectionHeader}>
            <FaCode />
            <h3>Problem Details</h3>
          </div>
          <div className={styles.formContent}>
            <div className={styles.inputGroup}>
              <Input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Problem Title"
                required
                hasError={!!error.title}
                floatingLabel={true}
              />
              {error.title && <p className={styles.errorText}>{error.title}</p>}
            </div>

            <div className={styles.inputGroup}>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Problem Description"
                rows={6}
                required
                hasError={!!error.description}
                floatingLabel={true}
              />
              {error.description && (
                <p className={styles.errorText}>{error.description}</p>
              )}
            </div>

            <div className={styles.formRow}>
              <div className={styles.inputGroup}>
                <Select
                  id="difficulty"
                  value={difficulty}
                  onChange={(e) => {
                    setDifficulty(e.target.value);
                    setError((prev) => ({ ...prev, difficulty: "" }));
                  }}
                  options={DIFFICULTY_OPTIONS}
                  placeholder="Select Difficulty"
                  required
                  hasError={!!error.difficulty}
                  floatingLabel={true}
                />
                {error.difficulty && (
                  <p className={styles.errorText}>{error.difficulty}</p>
                )}
              </div>

              <div className={styles.inputGroup}>
                <Textarea
                  id="constraints"
                  value={constraintsInput}
                  onChange={(e) => setConstraintsInput(e.target.value)}
                  placeholder="Constraints"
                  rows={5}
                  hasError={!!error.constraints}
                  floatingLabel={true}
                />
                {error.constraints && (
                  <p className={styles.errorText}>{error.constraints}</p>
                )}
              </div>
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="tags" className={styles.label}>
                <FaTags /> Tags
              </label>
              <div className={styles.customTagInput}>
                <div className={styles.tagList}>
                  {tags.map((tag, idx) => (
                    <div key={idx} className={styles.tag}>
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className={styles.removeTagBtn}
                        aria-label={`Remove tag ${tag}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <input
                    ref={tagInputRef}
                    id="tags"
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    placeholder={tags.length === 0 ? "Type and press Enter to add tags..." : ""}
                    className={styles.tagInputField}
                  />
                </div>
                <button
                  type="button"
                  className={styles.addTagBtn}
                  onClick={addTag}
                  disabled={!tagInput.trim()}
                  aria-label="Add tag"
                >
                  <FaPlus />
                </button>
              </div>
              {error.tags && <p className={styles.errorText}>{error.tags}</p>}
              <p className={styles.inputHint}>Use tags like arrays, pointers, sorting, dp</p>
            </div>
          </div>
        </div>

        <div className={styles.formSection}>
          <div className={styles.sectionHeader}>
            <FaCode />
            <h3>Test Cases</h3>
          </div>
          <div className={styles.formContent}>
            {testCases.map((testCase, index) => (
              <div key={index} className={styles.testCaseCard}>
                <div className={styles.testCaseHeader}>
                  <h4>Test Case {index + 1}</h4>
                  <div className={styles.testCaseActions}>
                    <Checkbox
                      id={`hidden-${index}`}
                      checked={testCase.isHidden}
                      onChange={(e) => updateTestCase(index, 'isHidden', e.target.checked)}
                      label="Hidden"
                      variant="switch"
                      size="md"
                      labelPosition="left"
                    />
                    {testCases.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        hoverEffect="standard"
                        onClick={() => removeTestCase(index)}
                      >
                        <FaTrash />
                      </Button>
                    )}
                  </div>
                </div>
                <div className={styles.testCaseInputs}>
                  <div className={styles.inputGroup}>
                    <Textarea
                      id={`input-${index}`}
                      value={testCase.input}
                      onChange={(e) => updateTestCase(index, 'input', e.target.value)}
                      placeholder="Enter test case input..."
                      rows={3}
                      hasError={!!error.testCases}
                      floatingLabel={true}
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <Textarea
                      id={`output-${index}`}
                      value={testCase.output}
                      onChange={(e) => updateTestCase(index, 'output', e.target.value)}
                      placeholder="Enter expected output..."
                      rows={3}
                      hasError={!!error.testCases}
                      floatingLabel={true}
                    />
                  </div>
                </div>
              </div>
            ))}
            
            {error.testCases && <p className={styles.errorText}>{error.testCases}</p>}
            
            <div className={styles.addTestCaseContainer}>
              <Button
                type="button"
                variant="outline"
                size="md"
                hoverEffect="standard"
                onClick={addTestCase}
              >
                <FaPlus />
              </Button>
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <Button type="submit" variant="primary" size="md" disabled={loading} hoverEffect="shine">
            {loading ? "Updating..." : "Update Problem"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default UpdateProblem;