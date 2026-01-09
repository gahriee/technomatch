import React, { useState } from "react";
import { FaCertificate } from "react-icons/fa";
import { IoMdRibbon, IoMdCalendar, IoIosEye, IoMdClose, IoMdDownload } from "react-icons/io";
import Button from "../../../components/common/Button";
import styles from "./CertificatesSection.module.scss";

const CertificatesSection = ({ items }) => {
  const [selectedCert, setSelectedCert] = useState(null);

  if (items.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyStateIcon}>
          <IoMdRibbon />
        </div>
        <p>You haven't earned any certificates yet. Keep participating!</p>
      </div>
    );
  }

  return (
    <>
      <div className={styles.certificatesGrid}>
        {items.map((cert) => (
          <div key={cert.id} className={styles.certificateCard}>
            <div className={styles.certHeader}>
              <div className={styles.certIcon}>
                <FaCertificate />
              </div>
              <div className={styles.certInfo}>
                <div className={styles.certTitle}>{cert.competition_title}</div>
                <div className={styles.certDate}>
                  <IoMdCalendar size={14} />
                  {cert.competition_date}
                </div>
              </div>
            </div>
            <div className={styles.certFooter}>
              <span className={styles.certReceived}>
                Received: {cert.received_at}
              </span>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setSelectedCert(cert)}
                hoverEffect="shine"
              >
                <IoIosEye /> View
              </Button>
            </div>
          </div>
        ))}
      </div>

      {selectedCert && (
        <div className={styles.modalOverlay}>
          <div className={styles.certModal}>
            
            <div className={styles.modalHeader}>
              <h3>Certificate Preview</h3>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => setSelectedCert(null)}
              >
                X
              </Button>
            </div>

            <div className={styles.previewContainer}>
              <iframe 
                src={`${selectedCert.certificate_url}#toolbar=0&navpanes=0&scrollbar=0&view=Fit`} 
                title={`Certificate for ${selectedCert.competition_title}`}
                scrolling="no" 
              >
                <p>
                  Your browser does not support PDFs. 
                  <a href={selectedCert.certificate_url} target="_blank" rel="noopener noreferrer">
                    Download the PDF
                  </a>
                  .
                </p>
              </iframe>
            </div>

            <div className={styles.modalMeta}>
              <h4>{selectedCert.competition_title}</h4>
              <p>Awarded on: {selectedCert.received_at}</p>
            </div>

            <div className={styles.modalActions}>
              <Button 
                variant="primary" 
                as="a"
                href={selectedCert.certificate_url}
                download={`Certificate-${selectedCert.competition_title}`}
                target="_blank"
                rel="noopener noreferrer"
                hoverEffect="shine"
              >
                <IoMdDownload /> Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CertificatesSection;