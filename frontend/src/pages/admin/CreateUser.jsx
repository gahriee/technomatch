import React, { useState, useEffect, useCallback } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
    FaInfoCircle,
    FaCheck,
    FaTimes,
    FaArrowLeft,
    FaUser,
    FaKey,
    FaShieldAlt,
    FaUpload,
} from "react-icons/fa";

import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import Textarea from "../../components/common/Textarea";
import { apiRequest } from "../../utils/apiRequests";
import { passwordValidation } from "../../utils/formUtils";
import styles from "./CreateUser.module.scss";
import Cropper from "react-easy-crop"; 

const CAMPUS_OPTIONS = [
    { value: 'valenzuela', label: 'Valenzuela Campus' },
    { value: 'quezon', label: 'Quezon Campus' },
    { value: 'antipolo', label: 'Antipolo Campus' },
    { value: 'pampanga', label: 'Pampanga Campus' },
    { value: 'nueva_ecija', label: 'Nueva Ecija Campus' },
    { value: 'laguna', label: 'Laguna Campus' }
];

const getCroppedImg = (imageSrc, pixelCrop, targetWidth = 200, targetHeight = 200) => {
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
        
        const croppedFile = new File([blob], "avatar.jpeg", { type: "image/jpeg" });
        const croppedUrl = URL.createObjectURL(croppedFile);
        
        resolve({ file: croppedFile, url: croppedUrl });
      }, "image/jpeg");
    };
    image.onerror = (error) => reject(error);
  });
};

const DEFAULT_ERROR_STATE = {
    firstName: "",
    lastName: "",
    username: "",
    gender: "",
    bio: "",
    university: "",
    email: "",
    password: "",
    confirmPassword: "",
    rank: "",
    points: "",
    avatar: "",
    general: "",
};

const STRENGTH_LEVELS = [
    { label: "None", color: "#ccc", score: 0 },
    { label: "Weak", color: "#FF4D4D", score: 1 },
    { label: "Fair", color: "#FFA500", score: 2 },
    { label: "Good", color: "#FFD700", score: 3 },
    { label: "Strong", color: "#4CAF50", score: 4 },
];

const GENDER_OPTIONS = [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
];

const CreateUser = () => {
    const { addNotification } = useOutletContext();
    const navigate = useNavigate();

    const [avatarKey, setAvatarKey] = useState(Date.now());
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [username, setUsername] = useState("");
    const [gender, setGender] = useState("");
    const [bio, setBio] = useState("");
    const [university, setUniversity] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [rank, setRank] = useState("");
    const [points, setPoints] = useState("");
    const [avatarFile, setAvatarFile] = useState(null); 
    const [avatarPreview, setAvatarPreview] = useState(null); 
    
    const [error, setError] = useState(DEFAULT_ERROR_STATE);
    const [loading, setLoading] = useState(false);
    const [ranks, setRanks] = useState([]);
    const [ranksLoading, setRanksLoading] = useState(true);
    const [passwordStrength, setPasswordStrength] = useState({
        score: 0,
        color: "",
        label: "",
    });
    const [criteria, setCriteria] = useState({
        lengthCheck: false,
        upperCheck: false,
        lowerCheck: false,
        numberCheck: false,
        specialCheck: false,
    });

    const [imageToCrop, setImageToCrop] = useState(null); 
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [showCropperModal, setShowCropperModal] = useState(false);

    const checkPasswordStrength = useCallback((password) => {
        const result = passwordValidation.checkStrength(password);
        
        setCriteria({
            lengthCheck: result.lengthCheck,
            upperCheck: result.upperCheck,
            lowerCheck: result.lowerCheck,
            numberCheck: result.numberCheck,
            specialCheck: result.specialCheck,
        });
        
        const strength = STRENGTH_LEVELS[Math.min(result.score, 4)] || STRENGTH_LEVELS[0];
        setPasswordStrength(strength);

        return result;
    }, []);

    useEffect(() => {
        const loadRanks = async () => {
            try {
                setRanksLoading(true);
                const token = localStorage.getItem("token");
                const response = await apiRequest(
                    "/api/admin/users/ranks",
                    null,
                    "get",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );
                
                if (response.status === 'success') {
                    const rankOptions = response.data.map(rank => ({
                        value: rank.title,
                        label: rank.title
                    }));
                    setRanks(rankOptions);
                    
                    if (rankOptions.length > 0) {
                        setRank(rankOptions[0].value);
                        setPoints("0");
                    }
                } else {
                    setRanks([]);
                }
            } catch (err) {
                if (addNotification) {
                    addNotification("error", "Failed to fetch ranks");
                }
            } finally {
                setRanksLoading(false);
            }
        };
        
        loadRanks();
    }, [addNotification]);

    const handleInputChange = useCallback((e, field) => {
        let value = e.target.value;
        
        switch (field) {
            case "firstName":
            case "lastName":
                value = value.replace(/[^a-zA-Z'-]/g, "");
                break;
            case "username":
                value = value.replace(/[^a-zA-Z0-9]/g, "");
                break;
            case "email":
            case "password":
            case "confirmPassword":
                value = value.replace(/\s/g, "");
                break;
            case "points":
                value = value.replace(/[^0-9]/g, "");
                const numValue = parseInt(value, 10);
                if (!isNaN(numValue)) {
                    value = Math.min(Math.max(numValue, 0), 100).toString();
                }
                break;
            default:
                break;
        }
        
        setFormData(field, value);
        setError((prev) => ({ ...prev, [field]: "" }));
        
        if (field === "password") {
            checkPasswordStrength(value);
        }
    }, [checkPasswordStrength]);

    const setFormData = useCallback((field, value) => {
        switch (field) {
            case "firstName":
                setFirstName(value);
                break;
            case "lastName":
                setLastName(value);
                break;
            case "username":
                setUsername(value);
                break;
            case "university":
                setUniversity(value);
                break;
            case "email":
                setEmail(value);
                break;
            case "password":
                setPassword(value);
                break;
            case "confirmPassword":
                setConfirmPassword(value);
                break;
            case "points":
                setPoints(value);
                break;
            default:
                break;
        }
    }, []);

    const handleAvatarChange = useCallback((e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith("image/")) {
                setError((prev) => ({ ...prev, avatar: "Please upload a valid image file" }));
                return;
            }
            setError((prev) => ({ ...prev, avatar: "" }));
            
            const reader = new FileReader();
            reader.onload = (ev) => {
                setImageToCrop(ev.target?.result);
                setShowCropperModal(true);
            };
            reader.readAsDataURL(file);

            e.target.value = null; 
        }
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
                200, 
                200  
            );
            
            setAvatarFile(croppedFile);
            setAvatarPreview(croppedUrl);
            
        } catch (e) {
            console.error("Error cropping image:", e);
            setError((prev) => ({ ...prev, avatar: "Failed to crop image." }));
            addNotification("error", "Failed to crop image.");
        } finally {
            handleCloseCropper();
            setLoading(false);
        }
    }, [imageToCrop, croppedAreaPixels, addNotification, handleCloseCropper]);


    const resetForm = useCallback(() => {
        setFirstName("");
        setLastName("");
        setUsername("");
        setGender("");
        setBio("");
        setUniversity("");
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        if (ranks.length > 0) {
            setRank(ranks[0].value);
            setPoints("0");
        } else {
            setRank("");
            setPoints("");
        }
        setAvatarFile(null);
        setAvatarPreview(null);
        setError(DEFAULT_ERROR_STATE);
        checkPasswordStrength("");
        setAvatarKey(Date.now());
        
        setImageToCrop(null);
        setCroppedAreaPixels(null);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setShowCropperModal(false);
    }, [checkPasswordStrength, ranks]);

    const validateForm = useCallback(() => {
        const newError = { ...DEFAULT_ERROR_STATE };
        let isValid = true;

        const requiredFields = [
            { field: "firstName", name: "First name", value: firstName },
            { field: "lastName", name: "Last name", value: lastName },
            { field: "username", name: "Username", value: username },
            { field: "gender", name: "Gender", value: gender },
            { field: "university", name: "University", value: university }, 
            { field: "email", name: "Email", value: email },
            { field: "password", name: "Password", value: password },
            { field: "confirmPassword", name: "Confirm password", value: confirmPassword }
        ];

        requiredFields.forEach(({ field, name, value }) => {
            if (!value) {
                newError[field] = `${name} is required`;
                isValid = false;
            }
        });
        
        if (!rank) {
            newError.rank = "Rank is required";
            isValid = false;
        }
        if (!points || points === "") {
            newError.points = "Points are required";
            isValid = false;
        }

        if (avatarFile && !avatarFile.type.startsWith("image/")) {
            newError.avatar = "Please upload a valid image file";
            isValid = false;
        }

        setError(newError);
        return isValid;
    }, [
        firstName, lastName, username, gender, university, email,
        password, confirmPassword, rank, points, avatarFile
    ]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError(DEFAULT_ERROR_STATE);
        setLoading(true);

        if (!validateForm()) {
            setLoading(false);
            addNotification("error", "Please fill in all required fields.");
            return;
        }

        const passwordCheck = checkPasswordStrength(password);
        
        if (!passwordValidation.isStrong(password)) {
            setError((prev) => ({
                ...prev,
                password: "Password must meet all criteria (see tooltip)",
            }));
            setLoading(false);
            addNotification("error", "Password does not meet requirements.");
            return;
        }

        if (password !== confirmPassword) {
            setError((prev) => ({ ...prev, confirmPassword: "Passwords do not match" }));
            setLoading(false);
            addNotification("error", "Passwords do not match.");
            return;
        }

        try {
            const formData = new FormData();
            formData.append("first_name", firstName);
            formData.append("last_name", lastName);
            formData.append("username", username);
            formData.append("gender", gender);
            formData.append("bio", bio);
            formData.append("university", university);
            formData.append("email", email);
            formData.append("password", password);
            formData.append("password_confirmation", confirmPassword);
            formData.append("rank", rank);
            formData.append("points", parseInt(points, 10));
            
            if (avatarFile) {
                formData.append("avatar", avatarFile); 
            }

            const token = localStorage.getItem("token");
            await apiRequest(
                "/api/admin/users",
                formData,
                "post",
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            addNotification("success", "User created successfully!");
            resetForm();
        } catch (err) {
            if (err.type === 'validation') {
                const validationErrors = err.errors;
                const newError = {
                    firstName: validationErrors.first_name || "",
                    lastName: validationErrors.last_name || "",
                    username: validationErrors.username || "",
                    gender: validationErrors.gender || "",
                    bio: validationErrors.bio || "",
                    university: validationErrors.university || "",
                    email: validationErrors.email || "",
                    password: validationErrors.password || "",
                    confirmPassword: validationErrors.password_confirmation || "",
                    rank: validationErrors.rank || "",
                    points: validationErrors.points || "",
                    avatar: validationErrors.avatar || "",
                };
                setError(newError);
                addNotification("error", "Please fix the errors in the form.");
            } else {
                setError((prev) => ({
                    ...prev,
                    general: "Something went wrong. Please try again.",
                }));
                addNotification("error", "Something went wrong while creating the user.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.headerContainer}>
                <h2>Create New Student</h2>
                <Button 
                    variant="outline" 
                    size="md"
                    onClick={() => navigate("/users")} 
                    hoverEffect="shine"
                >
                    <FaArrowLeft /> Back to List
                </Button>
            </div>
            
            {loading && (
                <div className={styles.loadingOverlay}>
                    <Spinner size="large" />
                    <p>Creating user...</p>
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
                        <FaUser />
                        <h3>Personal Information</h3>
                    </div>
                    <div className={styles.formContent}>
                        <div className={styles.avatarRow}>
                            <div className={styles.avatarContainer}>
                                <div className={styles.uploadWrapper}>
                                    <input
                                        key={avatarKey}
                                        id="avatar"
                                        type="file"
                                        onChange={handleAvatarChange}
                                        accept="image/*"
                                        className={styles.hiddenInput}
                                    />
                                    <label htmlFor="avatar" className={styles.uploadLabel}>
                                        {avatarPreview ? (
                                            <img src={avatarPreview} alt="Avatar preview" className={styles.avatarPreview} />
                                        ) : (
                                            <div className={styles.uploadPlaceholder}>
                                                <FaUpload />
                                                <span>Upload Avatar</span>
                                            </div>
                                        )}
                                    </label>
                                </div>
                                {error.avatar && <p className={styles.errorText}>{error.avatar}</p>}
                            </div>
                            
                            <div className={styles.personalInfo}>
                                <div className={styles.formRow}>
                                    <div className={styles.inputGroup}>
                                        <Input
                                            id="firstName"
                                            type="text"
                                            value={firstName}
                                            onChange={(e) => handleInputChange(e, "firstName")}
                                            placeholder="First Name"
                                            required
                                            hasError={!!error.firstName}
                                            floatingLabel={true}
                                        />
                                        {error.firstName && (
                                            <p className={styles.errorText}>{error.firstName}</p>
                                        )}
                                    </div>
                                    
                                    <div className={styles.inputGroup}>
                                        <Input
                                            id="lastName"
                                            type="text"
                                            value={lastName}
                                            onChange={(e) => handleInputChange(e, "lastName")}
                                            placeholder="Last Name"
                                            required
                                            hasError={!!error.lastName}
                                            floatingLabel={true}
                                        />
                                        {error.lastName && (
                                            <p className={styles.errorText}>{error.lastName}</p>
                                        )}
                                    </div>
                                </div>
                                
                                <div className={styles.formRow}>
                                    <div className={styles.inputGroup}>
                                        <Input
                                            id="username"
                                            type="text"
                                            value={username}
                                            onChange={(e) => handleInputChange(e, "username")}
                                            placeholder="Username"
                                            required
                                            hasError={!!error.username}
                                            floatingLabel={true}
                                        />
                                        {error.username && (
                                            <p className={styles.errorText}>{error.username}</p>
                                        )}
                                    </div>
                                    
                                    <div className={styles.inputGroup}>
                                        <Select
                                            id="gender"
                                            value={gender}
                                            onChange={(e) => {
                                                setGender(e.target.value);
                                                setError((prev) => ({ ...prev, gender: "" }));
                                            }}
                                            options={GENDER_OPTIONS}
                                            placeholder="Select Gender"
                                            required
                                            hasError={!!error.gender}
                                            floatingLabel={true}
                                        />
                                        {error.gender && (
                                            <p className={styles.errorText}>{error.gender}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div className={styles.inputGroup}>
                            <Textarea
                                id="bio"
                                value={bio}
                                onChange={(e) => {
                                    setBio(e.target.value);
                                    setError((prev) => ({ ...prev, bio: "" }));
                                }}
                                placeholder="Biography"
                                rows={4}
                                hasError={!!error.bio}
                                floatingLabel={true}
                                label="Biography (optional)"
                            />
                            {error.bio && <p className={styles.errorText}>{error.bio}</p>}
                        </div>
                        
                        <div className={styles.inputGroup}>
                            <Select
                                id="university"
                                value={university}
                                onChange={(e) => {
                                    setUniversity(e.target.value);
                                    setError((prev) => ({ ...prev, university: "" }));
                                }}
                                options={CAMPUS_OPTIONS}
                                placeholder="Select University/Campus"
                                hasError={!!error.university}
                                floatingLabel={true}
                                label="University/Campus (optional)"
                            />
                            {error.university && <p className={styles.errorText}>{error.university}</p>}
                        </div>
                    </div>
                </div>
                
                <div className={styles.formSection}>
                    <div className={styles.sectionHeader}>
                        <FaShieldAlt />
                        <h3>Game Statistics</h3>
                    </div>
                    <div className={styles.formContent}>
                        <div className={styles.formRow}>
                            <div className={styles.inputGroup}>
                                <Select
                                    id="rank"
                                    value={rank}
                                    onChange={(e) => {
                                        setRank(e.target.value);
                                        setError((prev) => ({ ...prev, rank: "" }));
                                    }}
                                    options={ranks}
                                    placeholder={ranksLoading ? "Loading ranks..." : ranks.length === 0 ? "No ranks available" : "Select Rank"}
                                    required
                                    hasError={!!error.rank}
                                    floatingLabel={true}
                                    disabled={ranksLoading || ranks.length === 0}
                                />
                                {error.rank && <p className={styles.errorText}>{error.rank}</p>}
                                {ranksLoading && <p className={styles.helpText}>Loading ranks...</p>}
                                {!ranksLoading && ranks.length === 0 && <p className={styles.helpText}>No ranks available</p>}
                            </div>
                            
                            <div className={styles.inputGroup}>
                                <Input
                                    id="points"
                                    type="number"
                                    value={points}
                                    onChange={(e) => handleInputChange(e, "points")}
                                    placeholder="Points (0-100)"
                                    required
                                    min="0"
                                    max="100"
                                    hasError={!!error.points}
                                    floatingLabel={true}
                                />
                                {error.points && <p className={styles.errorText}>{error.points}</p>}
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className={styles.formSection}>
                    <div className={styles.sectionHeader}>
                        <FaKey />
                        <h3>Account Credentials</h3>
                    </div>
                    <div className={styles.formContent}>
                        <div className={styles.formRow}>
                            <div className={styles.inputGroup}>
                                <Input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => handleInputChange(e, "email")}
                                    placeholder="Email Address"
                                    required
                                    hasError={!!error.email}
                                    floatingLabel={true}
                                />
                                {error.email && <p className={styles.errorText}>{error.email}</p>}
                            </div>
                            
                            <div className={styles.inputGroup}>
                                <Input
                                    id="roleDisplay"
                                    type="text"
                                    value="Student (Fixed Role)"
                                    placeholder="User Role"
                                    disabled={true}
                                    floatingLabel={true}
                                />
                                <p className={styles.helpText}>Role is automatically set to 'Student' for this section.</p>
                            </div>
                        </div>
                        
                        <div className={styles.formRow}>
                            <div className={styles.inputGroup}>
                                <div className={styles.passwordField}>
                                    <Input
                                        id="password"
                                        type="password"
                                        value={password}
                                        onChange={(e) => handleInputChange(e, "password")}
                                        placeholder="Password"
                                        required
                                        hasError={!!error.password}
                                        floatingLabel={true}
                                        isPassword={true}
                                    />
                                    <div className={styles.tooltipContainer}>
                                        <FaInfoCircle className={styles.infoIcon} />
                                        <div className={styles.tooltipContent}>
                                            <ul>
                                                <li>
                                                    {criteria.lengthCheck ? (
                                                        <FaCheck className={styles.checkIcon} />
                                                    ) : (
                                                        <FaTimes className={styles.timesIcon} />
                                                    )}
                                                    At least 8 characters
                                                </li>
                                                <li>
                                                    {criteria.upperCheck ? (
                                                        <FaCheck className={styles.checkIcon} />
                                                    ) : (
                                                        <FaTimes className={styles.timesIcon} />
                                                    )}
                                                    1 uppercase letter
                                                </li>
                                                <li>
                                                    {criteria.lowerCheck ? (
                                                        <FaCheck className={styles.checkIcon} />
                                                    ) : (
                                                        <FaTimes className={styles.timesIcon} />
                                                    )}
                                                    1 lowercase letter
                                                </li>
                                                <li>
                                                    {criteria.numberCheck ? (
                                                        <FaCheck className={styles.checkIcon} />
                                                    ) : (
                                                        <FaTimes className={styles.timesIcon} />
                                                    )}
                                                    1 number
                                                </li>
                                                <li>
                                                    {criteria.specialCheck ? (
                                                        <FaCheck className={styles.checkIcon} />
                                                    ) : (
                                                        <FaTimes className={styles.timesIcon} />
                                                    )}
                                                    1 special character
                                                </li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                                <div className={styles.passwordStrength}>
                                    <div className={styles.strengthProgress}>
                                        <div 
                                            className={styles.strengthBar}
                                            style={{ 
                                                width: `${(passwordStrength.score / 4) * 100}%`,
                                                backgroundColor: passwordStrength.color
                                            }}
                                        />
                                    </div>
                                    <div className={styles.strengthText}>
                                        Password Strength:
                                        <span 
                                            className={styles.strengthLabel}
                                            style={{ color: passwordStrength.color }}
                                        >
                                            {passwordStrength.label || "None"}
                                        </span>
                                    </div>
                                </div>
                                {error.password && <p className={styles.errorText}>{error.password}</p>}
                            </div>
                            
                            <div className={styles.inputGroup}>
                                <Input
                                    id="confirmPassword"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => handleInputChange(e, "confirmPassword")}
                                    placeholder="Confirm Password"
                                    required
                                    hasError={!!error.confirmPassword}
                                    floatingLabel={true}
                                    isPassword={true}
                                />
                                {error.confirmPassword && <p className={styles.errorText}>{error.confirmPassword}</p>}
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className={styles.formActions}>
                    <Button
                        type="submit"
                        variant="primary"
                        disabled={loading}
                        size="md"
                        hoverEffect="shine"
                    >
                        {loading ? "Creating..." : "Create Student"}
                    </Button>
                </div>
            </form>

            {showCropperModal && (
                <div className={styles.modalOverlay} onMouseDown={handleCloseCropper}>
                    <div className={styles.modalContent} onMouseDown={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3>Crop Avatar Image</h3>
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

export default CreateUser;