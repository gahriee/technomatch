import React, { useState, useEffect, useCallback } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import {
    FaInfoCircle,
    FaCheck,
    FaTimes,
    FaUser,
    FaKey,
    FaUpload,
    FaIdCard,
    FaExclamationTriangle
} from "react-icons/fa";

import Input from "../../components/common/Input";
import Select from "../../components/common/Select";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import { apiRequest } from "../../utils/apiRequests";
import { passwordValidation } from "../../utils/formUtils";
import { getStorageUrl } from "../../config/api";
import { useAuth } from "../../contexts/AuthContext";
import { useProfile } from "../../contexts/ProfileContext";
import styles from "./ChangeProfile.module.scss";
import Cropper from "react-easy-crop";

// Utility for cropping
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
    email: "",
    password: "",
    confirmPassword: "",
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

const ChangeProfile = () => {
    const { addNotification } = useOutletContext();
    const { userRole, logout } = useAuth();
    const { fetchProfile } = useProfile();
    const navigate = useNavigate();

    const [avatarKey, setAvatarKey] = useState(Date.now());
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [username, setUsername] = useState("");
    const [gender, setGender] = useState("");
    const [university, setUniversity] = useState(""); 
    const [email, setEmail] = useState("");
    const [role, setRole] = useState(""); 
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(null);
    
    const [error, setError] = useState(DEFAULT_ERROR_STATE);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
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
    
    // States for cropping
    const [imageToCrop, setImageToCrop] = useState(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [showCropperModal, setShowCropperModal] = useState(false);

    // 1. State for Logout Modal
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [logoutCountdown, setLogoutCountdown] = useState(3);

    // 2. Timer Effect for Logout
    useEffect(() => {
        let interval;
        if (showLogoutModal) {
            interval = setInterval(() => {
                setLogoutCountdown((prev) => {
                    if (prev <= 1) {
                        clearInterval(interval);
                        logout(); // Trigger actual logout
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [showLogoutModal, logout]);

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

    const fetchUserData = useCallback(async () => {
        if (!userRole) return;

        try {
            setInitialLoading(true);
            const token = localStorage.getItem("token");
            const apiEndpoint = `/api/${userRole}/profile`;

            const userResponse = await apiRequest(
                apiEndpoint, 
                {},
                "get",
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (userResponse.status === "success" && userResponse.data) {
                const user = userResponse.data;
                
                setFirstName(user.profile?.first_name || "");
                setLastName(user.profile?.last_name || "");
                setUsername(user.profile?.username || "");
                setGender(user.profile?.gender || "");
                setUniversity(user.profile?.university || "");
                setEmail(user.email || "");
                setRole(user.role || "");
                
                if (user.profile?.avatar) {
                    const rawAvatarPath = user.profile.avatar;
                    const avatarUrl = rawAvatarPath.startsWith('http') 
                        ? rawAvatarPath 
                        : getStorageUrl(rawAvatarPath);
                    setAvatarPreview(avatarUrl);
                }
            }
        } catch (err) {
            addNotification("error", "Failed to load profile data");
            console.error(err);
        } finally {
            setInitialLoading(false);
        }
    }, [userRole, addNotification]);

    useEffect(() => {
        fetchUserData();
    }, [fetchUserData]);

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
            case "email":
                setEmail(value);
                break;
            case "password":
                setPassword(value);
                break;
            case "confirmPassword":
                setConfirmPassword(value);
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


    const validateForm = useCallback(() => {
        const newError = { ...DEFAULT_ERROR_STATE };
        let isValid = true;

        const requiredFields = [
            { field: "firstName", name: "First name", value: firstName },
            { field: "lastName", name: "Last name", value: lastName },
            { field: "username", name: "Username", value: username },
            { field: "gender", name: "Gender", value: gender },
            { field: "email", name: "Email", value: email },
        ];

        requiredFields.forEach(({ field, name, value }) => {
            if (!value) {
                newError[field] = `${name} is required`;
                isValid = false;
            }
        });

        if (password) {
            if (!passwordValidation.isStrong(password)) {
                newError.password = "Password must meet all criteria (see tooltip)";
                isValid = false;
            }

            if (password !== confirmPassword) {
                newError.confirmPassword = "Passwords do not match";
                isValid = false;
            }
        }

        if (avatarFile && !avatarFile.type.startsWith("image/")) {
            newError.avatar = "Please upload a valid image file";
            isValid = false;
        }

        setError(newError);
        return isValid;
    }, [
        firstName, lastName, username, gender, email,
        password, confirmPassword, avatarFile
    ]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError(DEFAULT_ERROR_STATE);
        setLoading(true);

        if (!userRole) {
             setError((prev) => ({ ...prev, general: "User role not found. Cannot save." }));
             setLoading(false);
             return;
        }

        if (!validateForm()) {
            setError((prev) => ({ ...prev, general: "Please fix the validation errors below." }));
            setLoading(false);
            return;
        }

        if (password) {
            if (!passwordValidation.isStrong(password)) {
                setError((prev) => ({
                    ...prev,
                    password: "Password must meet all criteria (see tooltip)",
                }));
                setLoading(false);
                return;
            }

            if (password !== confirmPassword) {
                setError((prev) => ({ ...prev, confirmPassword: "Passwords do not match" }));
                setLoading(false);
                return;
            }
        }

        try {
            const formData = new FormData();
            formData.append("first_name", firstName);
            formData.append("last_name", lastName);
            formData.append("username", username);
            formData.append("gender", gender);
            formData.append("email", email);
            
            if (password) {
                formData.append("password", password);
                formData.append("password_confirmation", confirmPassword);
            }
            
            if (avatarFile) {
                formData.append("avatar", avatarFile);
            }

            const token = localStorage.getItem("token");
            const apiEndpoint = `/api/${userRole}/profile`;

            const response = await apiRequest(
                apiEndpoint, 
                formData,
                "post",
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            // 3. Trigger Modal instead of immediate logout
            if (response.action === 'logout') {
                setShowLogoutModal(true);
                return;
            }

            if (fetchProfile) {
                await fetchProfile();
            }

            addNotification("success", "Profile updated successfully!");

        } catch (err) {
            if (err.type === 'validation') {
                const validationErrors = err.errors;
                const newError = {
                    firstName: validationErrors.first_name || "",
                    lastName: validationErrors.last_name || "",
                    username: validationErrors.username || "",
                    gender: validationErrors.gender || "",
                    email: validationErrors.email || "",
                    password: validationErrors.password || "",
                    confirmPassword: validationErrors.password_confirmation || "",
                    avatar: validationErrors.avatar || "",
                    general: err.message || "Please fix the errors in the form.",
                };
                setError(newError);
                addNotification("error", "Please fix the errors in the form.");
            } else {
                setError((prev) => ({
                    ...prev,
                    general: "Something went wrong. Please try again.",
                }));
                addNotification("error", "Something went wrong. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    if (initialLoading) {
        return (
            <div className={styles.loadingContainer}>
                <Spinner size="large" />
                <p>Loading profile...</p>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.headerContainer}>
                <h2>My Profile</h2>
            </div>
            
            {loading && (
                <div className={styles.loadingOverlay}>
                    <Spinner size="large" />
                    <p>Updating profile...</p>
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
                                <div className={styles.formRow}>
                                        <div className={styles.inputGroup}>
                                            <Input
                                                id="university"
                                                type="text"
                                                value={university ? university.replace('_', ' ').toUpperCase() : ''}
                                                onChange={() => {}} 
                                                placeholder="University/Campus"
                                                disabled
                                                floatingLabel={true}
                                            />
                                            <p className={styles.helpText}>Contact admin to change campus</p>
                                        </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className={styles.formSection}>
                    <div className={styles.sectionHeader}>
                        <FaIdCard />
                        <h3>Account Details</h3>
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
                                    id="role"
                                    type="text"
                                    value={role.toUpperCase()}
                                    onChange={() => {}}
                                    placeholder="Account Role"
                                    disabled
                                    floatingLabel={true}
                                />
                                <p className={styles.helpText}>Role cannot be changed by user</p>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className={styles.formSection}>
                    <div className={styles.sectionHeader}>
                        <FaKey />
                        <h3>Change Password</h3>
                    </div>
                    <div className={styles.formContent}>
                        
                        <div className={styles.formRow}>
                            <div className={styles.inputGroup}>
                                <div className={styles.passwordField}>
                                    <Input
                                        id="password"
                                        type="password"
                                        value={password}
                                        onChange={(e) => handleInputChange(e, "password")}
                                        placeholder="New Password (leave blank to keep current)"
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
                                    placeholder="Confirm New Password"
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
                        {loading ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
            </form>
            
            {/* 4. Logout Warning Modal - Reusing generic styles but forcing center/clean layout */}
            {showLogoutModal && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent} style={{ maxWidth: '400px' }}>
                        <div className={styles.modalHeader}>
                            <h3>Password Changed</h3>
                        </div>
                        <div className={styles.modalBody} style={{ 
                            display: 'flex', 
                            flexDirection: 'column', 
                            alignItems: 'center', 
                            padding: '40px 24px',
                            textAlign: 'center' 
                        }}>
                            <FaExclamationTriangle size={48} color="#FFA500" style={{ marginBottom: '24px' }} />
                            <h4 style={{ margin: '0 0 16px 0', fontSize: '18px', color: 'var(--text)' }}>
                                Security Update Required
                            </h4>
                            <p style={{ margin: '0 0 24px 0', color: 'var(--secondary-text)', lineHeight: '1.5' }}>
                                Your password has been successfully updated. For security reasons, you will be logged out to sign in with your new credentials.
                            </p>
                            <div style={{ 
                                background: 'var(--secondary-bg)', 
                                padding: '12px 24px', 
                                borderRadius: '24px',
                                border: '1px solid var(--border)',
                                fontSize: '14px',
                                fontWeight: '500'
                            }}>
                                Logging out in <span style={{ color: 'var(--primary-color)', fontWeight: 'bold', fontSize: '16px' }}>{logoutCountdown}</span> seconds...
                            </div>
                        </div>
                    </div>
                </div>
            )}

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

export default ChangeProfile;