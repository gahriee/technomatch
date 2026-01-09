import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, Link, useParams, useOutletContext } from "react-router-dom";
import {
    FaArrowLeft,
    FaRibbon,
    FaExclamationTriangle,
    FaUpload,
    FaPalette,
} from "react-icons/fa";

import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import { apiRequest } from "../../utils/apiRequests";
import { getStorageUrl } from "../../config/api";
import styles from "./UpdateRank.module.scss";
import Cropper from "react-easy-crop";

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
        
        const croppedFile = new File([blob], "rank_icon.jpeg", { type: "image/jpeg" });
        const croppedUrl = URL.createObjectURL(croppedFile);
        
        resolve({ file: croppedFile, url: croppedUrl });
      }, "image/jpeg");
    };
    image.onerror = (error) => reject(error);
  });
};

const DEFAULT_ERROR_STATE = {
    title: "",
    icon: "",
    color: "",
    general: "",
};

const UpdateRank = () => {
    const { addNotification } = useOutletContext();
    const navigate = useNavigate();
    const { id } = useParams();

    const [title, setTitle] = useState("");
    const [color, setColor] = useState("#4287f5");
    const [iconFile, setIconFile] = useState(null);
    const [iconPreview, setIconPreview] = useState(null);
    
    const [error, setError] = useState(DEFAULT_ERROR_STATE);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    
    const [imageToCrop, setImageToCrop] = useState(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [showCropperModal, setShowCropperModal] = useState(false);

    useEffect(() => {
        const fetchRank = async () => {
            try {
                setInitialLoading(true);
                const token = localStorage.getItem("token");
                const response = await apiRequest(
                    `/api/admin/ranks/${id}`,
                    {},
                    "get",
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                if (response.status === "success" && response.data) {
                    const rank = response.data;
                    setTitle(rank.title || "");
                    setColor(rank.color || "#4287f5");
                    
                    if (rank.icon) {
                        setIconPreview(getStorageUrl(rank.icon));
                    }
                }
            } catch (err) {
                navigate("/ranks");
                addNotification("error", "Failed to load rank data");
            } finally {
                setInitialLoading(false);
            }
        };

        if (id) {
            fetchRank();
        }
    }, [id, addNotification, navigate]);

    const handleInputChange = useCallback((field, value) => {
        if (field === "title") {
            setTitle(value);
        } else if (field === "color") {
            setColor(value);
        }
        
        if (error[field]) {
            setError(prev => ({
                ...prev,
                [field]: ""
            }));
        }
    }, [error]);

    const handleIconUpload = useCallback((e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith("image/")) {
                setError(prev => ({
                    ...prev,
                    icon: "Please upload a valid image file"
                }));
                return;
            }
            
            setError(prev => ({
                ...prev,
                icon: ""
            }));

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
            
            setIconFile(croppedFile);
            setIconPreview(croppedUrl);
            
        } catch (e) {
            console.error("Error cropping image:", e);
            setError(prev => ({ ...prev, icon: "Failed to crop image." }));
            addNotification("error", "Failed to crop image.");
        } finally {
            handleCloseCropper();
            setLoading(false);
        }
    }, [imageToCrop, croppedAreaPixels, addNotification, handleCloseCropper]);

    const validateForm = useCallback(() => {
        const newErrors = { ...DEFAULT_ERROR_STATE };
        let isValid = true;

        if (!title.trim()) {
            newErrors.title = "Rank title is required";
            isValid = false;
        }

        if (!color) {
            newErrors.color = "Rank color is required";
            isValid = false;
        } else if (!/^#[0-9A-F]{6}$/i.test(color)) {
            newErrors.color = "Color must be a valid hex color (e.g. #FF5733)";
            isValid = false;
        }

        setError(newErrors);
        return isValid;
    }, [title, color]);

    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        setError(DEFAULT_ERROR_STATE);

        if (!validateForm()) {
            setError((prev) => ({ ...prev, general: "Please fix the validation errors below." }));
            return;
        }

        try {
            setLoading(true);
            
            const formData = new FormData();
            formData.append("_method", "PUT");
            formData.append("title", title.trim());
            formData.append("color", color);
            
            if (iconFile) {
                formData.append("icon", iconFile);
            }

            const token = localStorage.getItem("token");
            
            await apiRequest(
                `/api/admin/ranks/${id}`,
                formData,
                "post",
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            addNotification("success", "Rank updated successfully!");
            navigate("/ranks");
        } catch (err) {
            if (err.type === "validation") {
                const validationErrors = err.errors || {};
                const newError = {
                    title: validationErrors.title || "",
                    icon: validationErrors.icon || "",
                    color: validationErrors.color || "",
                    general: err.message || "Please fix the errors in the form.",
                };
                setError(newError);
                addNotification("error", "Please fix the errors in the form.");
            } else {
                setError(prev => ({
                    ...prev,
                    general: err.message || "Something went wrong while updating the rank."
                }));
                addNotification("error", "Something went wrong. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }, [validateForm, addNotification, title, color, iconFile, id, navigate]);

    if (initialLoading) {
        return (
            <div className={styles.loadingContainer}>
                <Spinner size="large" />
                <p>Loading rank data...</p>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.headerContainer}>
                <h2>Update Rank</h2>
                <Button
                    variant="outline"
                    size="md"
                    as={Link}
                    to="/ranks"
                    hoverEffect="standard"
                >
                    <FaArrowLeft /> Back to Ranks
                </Button>
            </div>

            {loading && (
                <div className={styles.loadingOverlay}>
                    <Spinner size="large" />
                    <p>Updating rank...</p>
                </div>
            )}

            <form onSubmit={handleSubmit} className={styles.formContainer}>
                {error.general && (
                    <div className={styles.errorBanner}>
                        <p>{error.general}</p>
                    </div>
                )}

                <div className={styles.warningBanner}>
                    <FaExclamationTriangle />
                    <div>
                        <p><strong>Important Rank Update Rules:</strong></p>
                        <ul>
                            <li>Rank order cannot be changed - it's automatically managed</li>
                            <li>Updating the icon will replace the current one</li>
                            <li>Choose colors that provide good contrast for readability</li>
                        </ul>
                    </div>
                </div>

                <div className={styles.formSection}>
                    <div className={styles.sectionHeader}>
                        <FaRibbon />
                        <h3>Rank Details</h3>
                    </div>
                    <div className={styles.formContent}>
                        <div className={styles.formRow}>
                            <div className={styles.formCol}>
                                <div className={styles.inputGroup}>
                                    <div className={styles.uploadWrapper}>
                                        <input
                                            id="icon"
                                            type="file"
                                            onChange={handleIconUpload}
                                            accept="image/*"
                                            className={styles.hiddenInput}
                                        />
                                        <label htmlFor="icon" className={styles.uploadLabel}>
                                            {iconPreview ? (
                                                <img src={iconPreview} alt="Icon preview" className={styles.iconPreview} />
                                            ) : (
                                                <div className={styles.uploadPlaceholder}>
                                                    <FaUpload />
                                                    <span>Upload New Icon</span>
                                                </div>
                                            )}
                                        </label>
                                    </div>
                                    {error.icon && <p className={styles.errorText}>{error.icon}</p>}
                                    <p className={styles.inputHint}>
                                        {iconPreview ? "Upload a new icon to replace the current one" : "Upload a custom icon for this rank (optional)"}
                                    </p>
                                </div>
                            </div>

                            <div className={styles.formCol}>
                                <div className={styles.inputGroup}>
                                    <Input
                                        id="title"
                                        type="text"
                                        value={title}
                                        onChange={(e) => handleInputChange("title", e.target.value)}
                                        placeholder="Rank Title (e.g. Grand Master, Expert)"
                                        required
                                        hasError={!!error.title}
                                        floatingLabel={true}
                                    />
                                    {error.title && <p className={styles.errorText}>{error.title}</p>}
                                </div>

                                <div className={styles.inputGroup}>
                                    <label htmlFor="color" className={styles.colorLabel}>
                                        <FaPalette /> Rank Color
                                    </label>
                                    <div className={styles.colorPickerWrapper}>
                                        <input
                                            id="color"
                                            type="color"
                                            value={color}
                                            onChange={(e) => handleInputChange("color", e.target.value)}
                                            className={styles.colorPicker}
                                        />
                                        <Input
                                            type="text"
                                            value={color}
                                            onChange={(e) => handleInputChange("color", e.target.value)}
                                            placeholder="Rank Color (Hex)"
                                            hasError={!!error.color}
                                            floatingLabel={true}
                                        />
                                    </div>
                                    {error.color && <p className={styles.errorText}>{error.color}</p>}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className={styles.formActions}>
                    <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        disabled={loading}
                        hoverEffect="shine"
                    >
                        {loading ? "Updating..." : "Update Rank"}
                    </Button>
                </div>
            </form>
            
            {showCropperModal && (
                <div className={styles.modalOverlay} onMouseDown={handleCloseCropper}>
                    <div className={styles.modalContent} onMouseDown={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3>Crop Rank Icon</h3>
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

export default UpdateRank;