import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./UpdateSeason.module.scss";
import { FaCalendarAlt, FaArrowLeft } from "react-icons/fa";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Spinner from "../../components/common/Spinner";
import { apiRequest } from "../../utils/apiRequests";

const UpdateSeason = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [form, setForm] = useState({ name: "", starts_at: "", ends_at: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSeason = async () => {
      setLoading(true);
      try {
        const res = await apiRequest(`/api/admin/seasons/${id}`, {}, 'get');
        if (res.status === 'success' && res.data) {
          const s = res.data;
          const toLocal = (val) => val ? new Date(val).toISOString().slice(0,16) : "";
          setForm({ name: s.name || "", starts_at: toLocal(s.starts_at), ends_at: toLocal(s.ends_at) });
        }
      } catch (err) {
        setError(err?.response?.data?.message || err.message || 'Failed to load season');
      } finally {
        setLoading(false);
      }
    };
    fetchSeason();
  }, [id]);

  const handleChange = (e) => {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/api/admin/seasons/${id}`, form, 'put');
      navigate('/seasons');
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to update season');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerContainer}>
        <h2>Update Season</h2>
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
          <p>Updating season...</p>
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
            {loading ? 'Saving...' : 'Update Season'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default UpdateSeason;


