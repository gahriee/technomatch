import React, { useState, useCallback } from 'react';
import { IoIosCloudUpload, IoIosClose, IoIosRefresh } from 'react-icons/io';
import Button from '../common/Button';
import { apiRequest } from '../../utils/apiRequests';
import styles from './ImportUsersModal.module.scss';
import UserTemplate from '../../assets/template.xlsx'; 

const ImportUsersModal = ({ isOpen, onClose, onSuccess, addNotification }) => {
    const [importFile, setImportFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState(null);

    const handleFileSelect = useCallback((e) => {
        const file = e.target.files[0];
        if (file) {
            const allowedTypes = [
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'application/vnd.ms-excel',
                'text/csv'
            ];
            
            if (!allowedTypes.includes(file.type)) {
                addNotification("error", "Please select a valid Excel file (.xlsx, .xls) or CSV file");
                return;
            }
            
            if (file.size > 10 * 1024 * 1024) { 
                addNotification("error", "File size must be less than 10MB");
                return;
            }
            
            setImportFile(file);
            setErrors(null);
        }
    }, [addNotification]);

    const handleImport = useCallback(async () => {
        if (!importFile) return;

        setLoading(true);
        setErrors(null);

        try {
            const token = localStorage.getItem("token");
            const formData = new FormData();
            formData.append('file', importFile);

            const response = await apiRequest(
                "/api/admin/users/import",
                formData,
                "post",
                { 
                    headers: { 
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'multipart/form-data'
                    } 
                }
            );

            if (response.status === "success") {
                addNotification("success", `Successfully imported ${response.data.imported_count} students`);
                onSuccess();
                onClose();
                setImportFile(null);
            } else {
                addNotification("error", response.message || "Import failed");
            }
        } catch (err) {
            if (err.data && err.data.data && err.data.data.errors) {
                setErrors(err.data.data.errors);
                addNotification("error", `Import failed: ${err.data.data.errors.length} validation errors found`);
            } else {
                addNotification("error", err.message || "Failed to import students");
            }
        } finally {
            setLoading(false);
        }
    }, [importFile, addNotification, onSuccess, onClose]);

    if (!isOpen) return null;

    return (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent}>
                <div className={styles.modalHeader}>
                    <h3>
                        <IoIosCloudUpload />
                        Import Students from Excel
                    </h3>
                    <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
                        <IoIosClose />
                    </Button>
                </div>
                
                <div className={styles.modalBody}>
                    {errors && (
                        <div className={styles.errorContainer}>
                            <h4>Import Validation Errors:</h4>
                            <ul className={styles.errorList}>
                                {errors.map((error, index) => (
                                    <li key={index} className={styles.errorItem}>{error}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    
                    <div className={styles.instructions}>
                        <h4>Excel File Format Requirements:</h4>
                        <ul>
                            <li>Download the template below to see the correct format</li>
                            <li><strong>Required columns:</strong> email, first_name, last_name</li>
                            <li>All users will be created as <strong>students</strong> automatically</li>
                            <li>Avatar will be automatically generated with user initials</li>
                            <li>Rank defaults to the lowest rank, Points default to 0</li>
                            <li>Password: Automatically set to "OLFU-ANT-LASTNAME"</li>
                        </ul>
                        <div className={styles.templateDownload}>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    const link = document.createElement('a');
                                    link.href = UserTemplate;
                                    link.download = 'user_import_template.xlsx';
                                    link.click();
                                }}
                                hoverEffect="shine"
                            >
                                <IoIosCloudUpload />
                                Download Template
                            </Button>
                        </div>
                    </div>
                    
                    <div className={styles.fileUpload}>
                        <input
                            type="file"
                            id="excelFile"
                            accept=".xlsx,.xls,.csv"
                            onChange={handleFileSelect}
                            disabled={loading}
                            style={{ display: 'none' }}
                        />
                        <label htmlFor="excelFile" className={styles.fileInputLabel}>
                            <IoIosCloudUpload />
                            {importFile ? importFile.name : 'Choose Excel File'}
                        </label>
                        
                        {importFile && (
                            <div className={styles.fileInfo}>
                                <span>Selected: {importFile.name}</span>
                                <span>Size: {(importFile.size / 1024 / 1024).toFixed(2)} MB</span>
                            </div>
                        )}
                    </div>
                </div>
                
                <div className={styles.modalFooter}>
                    <Button variant="outline" onClick={onClose} disabled={loading}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleImport}
                        disabled={!importFile || loading}
                        hoverEffect="shine"
                    >
                        {loading ? (
                            <>
                                <span className={styles.spinning}><IoIosRefresh /></span>
                                Importing...
                            </>
                        ) : (
                            <><IoIosCloudUpload /> Import Students</>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default ImportUsersModal;