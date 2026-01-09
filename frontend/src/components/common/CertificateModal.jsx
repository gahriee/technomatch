import React, { useState, useCallback, useEffect } from 'react';
import { IoIosCloudUpload, IoIosClose, IoIosRefresh, IoMdDocument, IoMdTrash } from 'react-icons/io';
import { FaCertificate, FaFilePdf } from 'react-icons/fa';
import Button from '../common/Button';
import Spinner from '../common/Spinner';
import styles from './ImportUsersModal.module.scss';

const CertificateModal = ({ isOpen, onClose, onUpload, onRemove, isLoading, participantName, existingCertificateUrl, addNotification }) => {
    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setFile(null);
            setPreviewUrl(existingCertificateUrl || null);
        }
    }, [isOpen, existingCertificateUrl]);

    useEffect(() => {
        return () => {
            if (previewUrl && previewUrl !== existingCertificateUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl, existingCertificateUrl]);

    const processFile = useCallback((selectedFile) => {
        if (!selectedFile) return;

        if (selectedFile.type !== 'application/pdf') {
            if (addNotification) addNotification("error", "Only PDF files are allowed.");
            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            if (addNotification) addNotification("error", "File size must be less than 5MB.");
            return;
        }

        setFile(selectedFile);
        
        const objectUrl = URL.createObjectURL(selectedFile);
        setPreviewUrl(objectUrl);
    }, [addNotification]);

    const handleFileSelect = useCallback((e) => {
        processFile(e.target.files[0]);
        e.target.value = null; 
    }, [processFile]);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files[0];
        processFile(droppedFile);
    }, [processFile]);

    const handleSubmit = useCallback(() => {
        if (file) {
            onUpload(file);
        }
    }, [file, onUpload]);

    const handleRemoveFile = useCallback((e) => {
        e.preventDefault();
        setFile(null);
        setPreviewUrl(existingCertificateUrl || null);
    }, [existingCertificateUrl]);

    if (!isOpen) return null;

    return (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContentLarge}>
                <div className={styles.modalHeader}>
                    <h3>
                        <FaCertificate />
                        {existingCertificateUrl ? "Manage Certificate" : "Attach Certificate"}
                    </h3>
                    <Button variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
                        <IoIosClose />
                    </Button>
                </div>
                
                <div className={styles.modalBody}>
                    <div className={styles.splitLayout}>
                        <div className={styles.leftPanel}>
                            {/* --- LOADING OVERLAY --- */}
                            {isLoading && (
                                <div className={styles.imageLoadingOverlay}>
                                    <Spinner size="lg" />
                                </div>
                            )}

                            {previewUrl ? (
                                <div className={styles.pdfPreviewContainer}>
                                    <h4>{file ? "New File Preview" : "Current Certificate"}</h4>
                                    <iframe 
                                        src={`${previewUrl}#toolbar=0&navpanes=0&view=Fit`} 
                                        title="Certificate Preview"
                                        scrolling="no"
                                    />
                                </div>
                            ) : (
                                <div className={styles.emptyPreview}>
                                    <FaFilePdf />
                                    <p>No Certificate Selected</p>
                                    <span>Upload a PDF to see preview</span>
                                </div>
                            )}
                        </div>

                        <div className={styles.rightPanel}>
                            <div className={styles.instructions}>
                                <h4>{existingCertificateUrl ? "Replace Certificate" : "Upload Certificate"}</h4>
                                <p style={{ fontSize: '13px', color: 'var(--secondary-text)', marginBottom: '8px' }}>
                                    Participant: <strong>{participantName}</strong>
                                </p>
                                <ul>
                                    <li>Supported format: <strong>PDF Only</strong></li>
                                    <li>Orientation: <strong>Landscape (Recommended)</strong></li>
                                    <li>Maximum file size: <strong>5MB</strong></li>
                                </ul>
                            </div>
                            
                            <div 
                                className={`${styles.fileUpload} ${isDragging ? styles.dragActive : ''}`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <input
                                    type="file"
                                    id="certFile"
                                    accept=".pdf"
                                    onChange={handleFileSelect}
                                    disabled={isLoading}
                                    style={{ display: 'none' }}
                                />
                                <label htmlFor="certFile" className={styles.fileInputLabel}>
                                    {file ? <IoMdDocument className={styles.activeIcon} /> : <IoIosCloudUpload />}
                                    <div className={styles.uploadText}>
                                        <span className={styles.mainText}>
                                            {file ? file.name : (existingCertificateUrl ? 'Drag new PDF to replace' : 'Click or Drag PDF Here')}
                                        </span>
                                        {!file && <span className={styles.subText}>Supports PDF only</span>}
                                    </div>
                                </label>
                                
                                {file && (
                                    <div className={styles.fileInfo}>
                                        <span>Size: {(file.size / 1024 / 1024).toFixed(2)} MB</span>
                                        <Button variant="text" size="sm" onClick={handleRemoveFile}>
                                            Remove Selection
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className={styles.modalFooter}>
                    {existingCertificateUrl && (
                        <Button 
                            variant="outline-error" 
                            onClick={onRemove} 
                            disabled={isLoading}
                            style={{ marginRight: 'auto' }} 
                        >
                            <IoMdTrash /> Delete Existing
                        </Button>
                    )}

                    <Button variant="outline" onClick={onClose} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSubmit}
                        disabled={!file || isLoading}
                        hoverEffect="shine"
                    >
                        {isLoading ? (
                            <>
                                <span className={styles.spinning}><IoIosRefresh /></span>
                                Uploading...
                            </>
                        ) : (
                            <><FaCertificate /> {existingCertificateUrl ? "Replace Certificate" : "Attach Certificate"}</>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default CertificateModal;