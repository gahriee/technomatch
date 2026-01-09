import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./CreateSeason.module.scss";
import { FaCalendarAlt, FaInfoCircle, FaArrowLeft } from "react-icons/fa";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Spinner from "../../components/common/Spinner";
import { apiRequest } from "../../utils/apiRequests";

const CreateSeason = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", starts_at: "", ends_at: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiRequest('/api/admin/seasons', form, 'post');
      navigate('/seasons');
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to create season');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerContainer}>
        <h2>Create Season</h2>
        <Button 
          variant="outline" 
          size="md"
          onClick={() => navigate("/seasons")} 
          hoverEffect="shine"
        >
          <FaArrowLeft /> Back to Seasons
        </Button>
      </div>

      {loading && (
        <div className={styles.loadingOverlay}>
          <Spinner size="large" />
          <p>Creating season...</p>
        </div>
      )}

      <form className={styles.formContainer} onSubmit={handleSubmit}>
        {error && (
          <div className={styles.errorBanner}>
            <p>{error}</p>
          </div>
        )}

        <div className={styles.formSection}>
          <div className={styles.sectionHeader}>
            <FaCalendarAlt />
            <h3>Season Details</h3>
          </div>
          <div className={styles.formContent}>
            <div className={styles.formRow}>
              <div className={styles.inputGroup}>
                <Input id="name" type="text" value={form.name} onChange={handleChange} placeholder="Season Name" required floatingLabel={true} />
              </div>
            </div>
            <div className={styles.formRow}>
              <div className={styles.inputGroup}>
                <Input id="starts_at" type="datetime-local" value={form.starts_at} onChange={handleChange} required floatingLabel={true} label="Starts At" />
              </div>
              <div className={styles.inputGroup}>
                <Input id="ends_at" type="datetime-local" value={form.ends_at} onChange={handleChange} floatingLabel={true} label="Ends At (optional)" />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <Button type="submit" variant="primary" disabled={loading} size="md" hoverEffect="shine">
            {loading ? 'Creating...' : 'Create Season'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default CreateSeason;


