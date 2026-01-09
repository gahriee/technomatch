import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import styles from "./UpdateCompetition.module.scss";
import Input from "../../components/common/Input";
import Textarea from "../../components/common/Textarea";
import Select from "../../components/common/Select";
import DatePicker from "../../components/common/DatePicker";
import TimePicker from "../../components/common/TimePicker";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import { apiRequest } from "../../utils/apiRequests";
import { FaArrowLeft, FaUpload, FaEye, FaEyeSlash } from "react-icons/fa";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import Cropper from "react-easy-crop"; 

const getCroppedImg = (imageSrc, pixelCrop, targetWidth = 400, targetHeight = 400) => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.src = imageSrc;
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        reject(new Error("Failed to get 2D context"));
        return;
      }

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0, 
        0, 
        targetWidth, 
        targetHeight 
      );

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Canvas is empty"));
          return;
        }
        
        const croppedFile = new File([blob], "poster.jpeg", { type: "image/jpeg" });
        const croppedUrl = URL.createObjectURL(croppedFile);
        
        resolve({ file: croppedFile, url: croppedUrl });
      }, "image/jpeg");
    };
    image.onerror = (error) => reject(error);
  });
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open for Registration" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const LANGUAGE_OPTIONS = [
  { value: 71, label: "Python (3.8.1)" },
  { value: 62, label: "Java (OpenJDK 13)" },
  { value: 52, label: "C (GCC 9.2.0)" },
];

const AUTO_ACCEPT_OPTIONS = [
  { value: "false", label: "Manual Approval" },
  { value: "true", label: "Auto-accept" },
];

const DEFAULT_ERRORS = {
  title: "",
  description: "",
  poster: "",
  date: "",
  time: "",
  duration: "",
  status: "",
  password: "",
  general: "",
};

const UpdateCompetition = () => {
  const navigate = useNavigate();
  const { addNotification } = useOutletContext();
  const { id } = useParams();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [posterFile, setPosterFile] = useState(null); 
  const [posterPreview, setPosterPreview] = useState(null); 
  const [status, setStatus] = useState("draft");
  const [languageId, setLanguageId] = useState(71);
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isAutoAccept, setIsAutoAccept] = useState("false");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState(DEFAULT_ERRORS);
  const [problems, setProblems] = useState([]);
  const [selectedProblems, setSelectedProblems] = useState([]);
  const [problemsLoading, setProblemsLoading] = useState(true);
  const [problemSearch, setProblemSearch] = useState("");
  const [problemDifficulty, setProblemDifficulty] = useState("");
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [showProblemModal, setShowProblemModal] = useState(false);
  const [problemPage, setProblemPage] = useState(1);
  const [problemPagination, setProblemPagination] = useState({});

  const [imageToCrop, setImageToCrop] = useState(null); 
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [showCropperModal, setShowCropperModal] = useState(false);

  const fetchCompetitionData = useCallback(async () => {
    try {
      setInitialLoading(true);
      const token = localStorage.getItem("token");
      
      const response = await apiRequest(
        `/api/professor/competitions/${id}`,
        {},
        "get",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.status === "success" && response.data) {
        const competition = response.data;
        
        setTitle(competition.title || "");
        setDescription(competition.description || "");
        setStatus(competition.status || "draft");
        setLanguageId(competition.language_id || 71);
        setIsPrivate(competition.is_private || false);
        setPassword(""); 
        setIsAutoAccept(competition.is_autoaccept ? "true" : "false");
        
        let formattedDate = competition.date || "";
        if (formattedDate && formattedDate.includes('T')) {
          formattedDate = formattedDate.split('T')[0];
        }
        setDate(formattedDate);
        
        setTime(competition.time || "");
        setDuration(competition.duration?.toString() || "");
        
        if (competition.poster) {
          setPosterPreview(competition.poster_url || competition.poster);
        }
        
        if (competition.problems && competition.problems.length > 0) {
          const problemIds = competition.problems.map(p => p.problem_id || p.id);
          setSelectedProblems(problemIds);
        }
      }
    } catch (err) {
      addNotification("error", "Failed to load competition data");
      navigate("/competitions");
    } finally {
      setInitialLoading(false);
    }
  }, [id, addNotification, navigate]);

  useEffect(() => {
    if (id) {
      fetchCompetitionData();
    }
  }, [id, fetchCompetitionData]);

  const loadProblems = useCallback(async (page = problemPage) => {
    try {
      setProblemsLoading(true);
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (problemSearch) params.append('search', problemSearch);
      if (problemDifficulty) params.append('difficulty', problemDifficulty);
      params.append('page', page);
      params.append('rows', '10');
      
      const response = await apiRequest(
        `/api/professor/competitions/problems?${params.toString()}`,
        null,
        "get",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      if (response.status === 'success') {
        setProblems(response.data.items || []);
        setProblemPagination(response.data.pagination || {});
      } else {
        setProblems([]);
        setProblemPagination({});
      }
    } catch (err) {
      setProblems([]);
      setProblemPagination({});
    } finally {
      setProblemsLoading(false);
    }
  }, [problemSearch, problemDifficulty, problemPage]);

  useEffect(() => {
    if (!initialLoading) {
      setProblemPage(1);
      loadProblems(1);
    }
  }, [problemSearch, problemDifficulty, initialLoading]);

  const handleProblemToggle = useCallback((problemId) => {
    setSelectedProblems(prev => {
      if (prev.includes(problemId)) {
        return prev.filter(id => id !== problemId);
      } else {
        return [...prev, problemId];
      }
    });
  }, []);

  const handleViewProblem = useCallback((problem) => {
    setSelectedProblem(problem);
    setShowProblemModal(true);
  }, []);

  const handleCloseProblemModal = useCallback(() => {
    setShowProblemModal(false);
    setSelectedProblem(null);
  }, []);

  const handleProblemPageChange = useCallback((page) => {
    setProblemPage(page);
    loadProblems(page);
  }, [loadProblems]);

  const onPosterChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError((prev) => ({ ...prev, poster: "Please upload an image file" }));
      return;
    }
    setError((prev) => ({ ...prev, poster: "" }));
    
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageToCrop(ev.target?.result);
      setShowCropperModal(true);
    };
    reader.readAsDataURL(file);
    
    e.target.value = null;
  }, []);

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCloseCropper = useCallback(() => {
    setShowCropperModal(false);
    setImageToCrop(null);
    setZoom(1);
    setCrop({ x: 0, y: 0 });
  }, []);

  const handleCropSave = useCallback(async () => {
    if (!croppedAreaPixels || !imageToCrop) return;

    try {
      setLoading(true); 
      const { file: croppedFile, url: croppedUrl } = await getCroppedImg(
        imageToCrop,
        croppedAreaPixels,
        400, 
        400 
      );
      
      setPosterFile(croppedFile);
      setPosterPreview(croppedUrl);
      
    } catch (e) {
      setError((prev) => ({ ...prev, poster: "Failed to crop image." }));
      addNotification("error", "Failed to crop image.");
    } finally {
      handleCloseCropper();
      setLoading(false);
    }
  }, [imageToCrop, croppedAreaPixels, addNotification, handleCloseCropper]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(DEFAULT_ERRORS);

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("title", title.trim());
      formData.append("description", description);
      formData.append("status", status);
      if (date) formData.append("date", date);
      formData.append("time", time || "00:00");
      if (duration) formData.append("duration", duration);
      const totalScore = selectedProblems.length * 20;
      if (totalScore > 0) {
        formData.append("total_score", totalScore);
      }
      if (languageId) formData.append("language_id", languageId);
      formData.append("is_private", isPrivate ? 1 : 0);
      if (isPrivate && password) formData.append("password", password);
      formData.append("is_autoaccept", isAutoAccept === "true" ? 1 : 0);
      
      if (posterFile) formData.append("poster", posterFile);
      
      selectedProblems.forEach((problemId, index) => {
        formData.append(`problems[${index}]`, problemId);
      });

      const token = localStorage.getItem("token");
      await apiRequest(
        `/api/professor/competitions/${id}`,
        formData,
        "post",
        { headers: { "Content-Type": "multipart/form-data", Authorization: `Bearer ${token}` } }
      );

      addNotification("success", "Competition updated successfully!");
      
    } catch (err) {
      if (err.type === 'validation') {
        const validationErrors = err.errors;
        const newError = {
          title: validationErrors.title || "",
          description: validationErrors.description || "",
          poster: validationErrors.poster || "",
          date: validationErrors.date || "",
          time: validationErrors.time || "",
          duration: validationErrors.duration || "",
          status: validationErrors.status || "",
          password: validationErrors.password || "",
        };
        setError(newError);
        addNotification("error", "Please fix the errors in the form.");
      } else {
        const msg = err?.message || "Failed to update competition";
        setError((prev) => ({ ...prev, general: msg }));
        addNotification("error", "Something went wrong while updating the competition.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className={styles.loadingContainer}>
        <Spinner size="large" />
        <p>Loading competition data...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.headerContainer}>
        <h2>Update Competition</h2>
        <Button
          variant="outline"
          onClick={() => navigate("/competitions")}
          hoverEffect="shine"
        >
          <FaArrowLeft /> Back to Competitions
        </Button>
      </div>

      {loading && (
        <div className={styles.loadingOverlay}>
          <Spinner size="large" />
          <p>Updating competition...</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.formContainer}>
        {error.general && (
          <div className={styles.errorBanner}><p>{error.general}</p></div>
        )}

        <div className={styles.formSection}>
          <div className={styles.sectionHeader}>
            <h3>Competition Details</h3>
          </div>
          <div className={styles.formContent}>
            <div className={styles.posterRow}>
              <div className={styles.posterContainer}>
                <div className={styles.uploadWrapper}>
                  <input id="poster" type="file" accept="image/*" onChange={onPosterChange} className={styles.hiddenInput} />
                  <label htmlFor="poster" className={styles.uploadLabel}>
                    {posterPreview ? (
                      <img src={posterPreview} alt="Poster preview" className={styles.posterPreview} />
                    ) : (
                      <div className={styles.uploadPlaceholder}>
                        <FaUpload />
                        <span>Upload poster (400x400)</span>
                      </div>
                    )}
                  </label>
                </div>
                {error.poster && <p className={styles.errorText}>{error.poster}</p>}
              </div>
              
              <div className={styles.competitionInfo}>
                <div className={styles.formRow}>
                  <div className={styles.inputGroup}>
                    <Input id="title" value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Competition Title" required floatingLabel={true} />
                    {error.title && <p className={styles.errorText}>{error.title}</p>}
                  </div>
                  <div className={styles.inputGroup}>
                    <Select id="status" value={status} onChange={(e)=>setStatus(e.target.value)} options={STATUS_OPTIONS} placeholder="Status" required floatingLabel={true} />
                    {error.status && <p className={styles.errorText}>{error.status}</p>}
                  </div>
                  <div className={styles.inputGroup}>
                    <Select
                      id="is_private"
                      value={isPrivate ? "private" : "public"}
                      onChange={(e)=>setIsPrivate(e.target.value === "private")}
                      options={[
                        { value: "public", label: "Public" },
                        { value: "private", label: "Private" }
                      ]}
                      placeholder="Visibility"
                      floatingLabel={true}
                    />
                  </div>
                  {isPrivate && (
                    <div className={styles.inputGroup}>
                      <div className={styles.passwordContainer}>
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e)=>setPassword(e.target.value)}
                          placeholder="Enter new password (6 characters) or leave blank to keep current"
                          hasError={!!error.password}
                          floatingLabel={true}
                          maxLength={6}
                        />
                        <button
                          type="button"
                          className={styles.passwordToggle}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>
                      {error.password && <p className={styles.errorText}>{error.password}</p>}
                    </div>
                  )}
                </div>
                
                <div className={styles.formRow}>
                  <div className={styles.inputGroup}>
                    <Select
                      id="is_autoaccept"
                      value={isAutoAccept}
                      onChange={(e) => setIsAutoAccept(e.target.value)}
                      options={AUTO_ACCEPT_OPTIONS}
                      placeholder="Participant Approval"
                      floatingLabel={true}
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <DatePicker
                      id="date"
                      value={date}
                      onChange={(e)=>setDate(e.target.value)}
                      label="Date"
                      required
                      hasError={!!error.date}
                      floatingLabel={true}
                      min={new Date().toISOString().split('T')[0]} 
                    />
                    {error.date && <p className={styles.errorText}>{error.date}</p>}
                  </div>
                  <div className={styles.inputGroup}>
                    <TimePicker
                      id="time"
                      value={time}
                      onChange={(e)=>setTime(e.target.value)}
                      label="Time"
                      required
                      hasError={!!error.time}
                      floatingLabel={true}
                    />
                    {error.time && <p className={styles.errorText}>{error.time}</p>}
                  </div>
                  <div className={styles.inputGroup}>
                    <Input
                      id="duration"
                      type="number"
                      value={duration}
                      onChange={(e)=>setDuration(e.target.value)}
                      placeholder="Duration (minutes)"
                      required
                      min="1"
                      hasError={!!error.duration}
                      floatingLabel={true}
                    />
                    {error.duration && <p className={styles.errorText}>{error.duration}</p>}
                  </div>
                </div>
                
                <div className={styles.inputGroup}>
                  <Textarea id="description" value={description} onChange={(e)=>setDescription(e.target.value)} placeholder="Description" rows={4} floatingLabel={true} />
                  {error.description && <p className={styles.errorText}>{error.description}</p>}
                </div>
                <div className={styles.formRow}>
                  <div className={styles.inputGroup}>
                    <Select
                      id="language_id"
                      value={languageId}
                      onChange={(e)=>setLanguageId(parseInt(e.target.value))}
                      options={LANGUAGE_OPTIONS}
                      placeholder="Select Language"
                      floatingLabel={true}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.formSection}>
          <div className={styles.sectionHeader}>
            <h3>Problem Selection</h3>
          </div>
          <div className={styles.formContent}>
            <div className={styles.problemFilters}>
              <div className={styles.filterRow}>
                <Input
                  id="problemSearch"
                  value={problemSearch}
                  onChange={(e) => setProblemSearch(e.target.value)}
                  placeholder="Search problems..."
                  floatingLabel={true}
                />
                <Select
                  id="problemDifficulty"
                  value={problemDifficulty}
                  onChange={(e) => setProblemDifficulty(e.target.value)}
                  options={[
                    { value: "", label: "All Difficulties" },
                    { value: "easy", label: "Easy" },
                    { value: "medium", label: "Medium" },
                    { value: "hard", label: "Hard" }
                  ]}
                  floatingLabel={true}
                />
              </div>
            </div>

            {problemsLoading ? (
              <div className={styles.loadingContainer}>
                <Spinner size="medium" />
                <p>Loading problems...</p>
              </div>
            ) : problems.length === 0 ? (
              <div className={styles.emptyState}>
                <p>No problems found. Try adjusting your search or create some problems first.</p>
              </div>
            ) : (
              <div className={styles.problemList}>
                {problems.map((problem) => (
                  <div
                    key={problem.id}
                    className={`${styles.problemListItem} ${selectedProblems.includes(problem.id) ? styles.selected : ''}`}
                    onClick={() => handleProblemToggle(problem.id)}
                  >
                    <div className={styles.problemInfo}>
                      <div className={styles.problemTitle}>
                        {problem.title}
                      </div>
                      <div className={`${styles.problemDifficulty} ${styles[`difficulty${problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}`]}`}>
                        {problem.difficulty}
                      </div>
                    </div>
                    <div className={styles.problemActions}>
                      <Button
                        type="button"
                        variant="outline"
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewProblem(problem);
                        }}
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {problems.length > 0 && (
              <div className={styles.problemPagination}>
                <div className={styles.paginationControls}>
                  <div className={styles.paginationInfo}>
                    {problemPagination.current_page && problemPagination.total_pages
                      ? `Page ${problemPagination.current_page} of ${problemPagination.total_pages}`
                      : `Page ${problemPagination.current_page || 1} of ${problemPagination.total_pages || 1}`}
                    {problemPagination.total && ` (${problemPagination.total} total problems)`}
                  </div>

                  <div className={styles.paginationPages}>
                    <div className={styles.paginationButtons}>
                      <Button
                        onClick={() => handleProblemPageChange((problemPagination.current_page || 1) - 1)}
                        variant="outline"
                        disabled={(problemPagination.current_page || 1) <= 1}
                        size="sm"
                      >
                        <IoIosArrowBack />
                      </Button>
                      <div className={styles.pageNumbers}>
                        {(problemPagination.total_pages > 0 || problems.length === 0) ? (
                          [...Array(Math.max(problemPagination.total_pages || 1, 1))].map((_, index) => {
                            const pageNumber = index + 1;
                            const currentPage = problemPagination.current_page || 1;
                            const totalPages = problemPagination.total_pages || 1;
                            
                            if (
                              pageNumber === 1 ||
                              pageNumber === totalPages ||
                              (pageNumber >= currentPage - 1 && 
                              pageNumber <= currentPage + 1)
                            ) {
                              return (
                                <Button
                                  key={pageNumber}
                                  onClick={() => handleProblemPageChange(pageNumber)}
                                  variant={pageNumber === currentPage ? "primary" : "outline"}
                                  size="sm"
                                >
                                  {pageNumber}
                                </Button>
                              );
                            } else if (
                              (pageNumber === 2 && currentPage > 3) ||
                              (pageNumber === totalPages - 1 && 
                              currentPage < totalPages - 2)
                            ) {
                              return <span key={pageNumber} className={styles.pageDots}>...</span>;
                            } else {
                              return null;
                            }
                          })
                        ) : null}
                      </div>
                      <Button
                        onClick={() => handleProblemPageChange((problemPagination.current_page || 1) + 1)}
                        variant="outline"
                        disabled={
                          (problemPagination.current_page || 1) >= (problemPagination.total_pages || 1) ||
                          !problemPagination.total_pages
                        }
                        size="sm"
                      >
                        <IoIosArrowForward />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedProblems.length > 0 && (
              <div className={styles.selectedCount}>
                {selectedProblems.length} problem{selectedProblems.length !== 1 ? 's' : ''} selected
                <div className={styles.scoreInfo}>
                  Total Score: {selectedProblems.length * 20} points (20 points per problem)
                </div>
              </div>
            )}
          </div>
        </div>

        <div className={styles.formActions}>
          <Button type="submit" variant="primary" hoverEffect="shine">Update Competition</Button>
        </div>
      </form>

      {showProblemModal && selectedProblem && (
        <div className={styles.modalOverlay} onClick={handleCloseProblemModal}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>{selectedProblem.title}</h3>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.problemDetails}>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Difficulty:</span>
                  <span className={`${styles.difficultyBadge} ${styles[`difficulty${selectedProblem.difficulty.charAt(0).toUpperCase() + selectedProblem.difficulty.slice(1)}`]}`}>
                    {selectedProblem.difficulty}
                  </span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Description:</span>
                  <p className={styles.problemDescription}>
                    {selectedProblem.description}
                  </p>
                </div>
                {selectedProblem.constraints && (
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Constraints:</span>
                    <ul className={styles.constraintsList}>
                      {Array.isArray(selectedProblem.constraints) ? 
                        selectedProblem.constraints.map((constraint, index) => (
                          <li key={index}>{constraint}</li>
                        )) : 
                        <li>{selectedProblem.constraints}</li>
                      }
                    </ul>
                  </div>
                )}
                {selectedProblem.tags && selectedProblem.tags.length > 0 && (
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Tags:</span>
                    <div className={styles.tagsList}>
                      {Array.isArray(selectedProblem.tags) ? 
                        selectedProblem.tags.map((tag, index) => (
                          <span key={index} className={styles.tag}>{tag}</span>
                        )) : 
                        <span className={styles.tag}>{selectedProblem.tags}</span>
                      }
                    </div>
                  </div>
                )}
                {selectedProblem.input && (
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Input:</span>
                    <div className={styles.codeBlock}>
                      <pre>{selectedProblem.input}</pre>
                    </div>
                  </div>
                )}
                {selectedProblem.output && (
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Expected Output:</span>
                    <div className={styles.codeBlock}>
                      <pre>{selectedProblem.output}</pre>
                    </div>
                  </div>
                )}
                {selectedProblem.testCases && selectedProblem.testCases.length > 0 ? (
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Test Cases:</span>
                    <div className={styles.testCasesList}>
                      {selectedProblem.testCases.map((testCase, index) => (
                        <div key={index} className={styles.testCase}>
                          <div className={styles.testCaseHeader}>
                            <span className={styles.testCaseNumber}>Test Case {index + 1}</span>
                          </div>
                          <div className={styles.testCaseContent}>
                            <div className={styles.testCaseField}>
                              <span className={styles.testCaseLabel}>Input:</span>
                              <div className={styles.codeBlock}>
                                <pre>{testCase.input}</pre>
                              </div>
                            </div>
                            <div className={styles.testCaseField}>
                              <span className={styles.testCaseLabel}>Expected Output:</span>
                              <div className={styles.codeBlock}>
                                <pre>{testCase.output}</pre>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Test Cases:</span>
                    <p className={styles.noTestCases}>No test cases available</p>
                  </div>
                )}
              </div>
            </div>
            <div className={styles.modalFooter}>
              <Button variant="outline" onClick={handleCloseProblemModal}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {showCropperModal && (
        <div className={styles.modalOverlay} onMouseDown={handleCloseCropper}>
          <div className={styles.modalContent} onMouseDown={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Crop Poster Image</h3>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.cropperContainer}>
                <Cropper
                  image={imageToCrop}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                />
              </div>
              <div className={styles.sliderContainer}>
                <label>Zoom</label>
                <input
                  type="range"
                  value={zoom}
                  min={1}
                  max={3}
                  step={0.1}
                  aria-labelledby="Zoom"
                  onChange={(e) => setZoom(e.target.value)}
                  className={styles.slider}
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <Button variant="outline" onClick={handleCloseCropper}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleCropSave} hoverEffect="shine">
                Save Crop
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpdateCompetition;