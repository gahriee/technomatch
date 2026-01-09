import React, { useCallback, useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import styles from "./Competition.module.scss";
import { apiRequest } from "../../utils/apiRequests";
import ModuleLoader from "../../components/common/ModuleLoader";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import { IoIosRefresh, IoIosOptions, IoMdLock } from "react-icons/io";
import { FaFilter } from "react-icons/fa";

import AvailableCompetitionsSection from "./sections/AvailableCompetitionsSection";
import MyCompetitionsSection from "./sections/MyCompetitionsSection";
import CertificatesSection from "./sections/CertificatesSection";

import CompetitionDetailModal from "./sections/modals/CompetitionDetailModal";
import JoinPrivateModal from "./sections/modals/JoinPrivateModal";
import GeneralJoinPrivateModal from "./sections/modals/GeneralJoinPrivateModal";
import SuccessModal from "./sections/modals/SuccessModal";

const Competition = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMounted = useRef(false);
  
  const activeTab = searchParams.get("tab") || "competitions";
  const setActiveTab = (tab) => setSearchParams({ tab });

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [joinLoading, setJoinLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  const [modalItem, setModalItem] = useState(null);
  const [joinModal, setJoinModal] = useState({ show: false, competition: null, password: "", showPassword: false });
  const [privateJoinModal, setPrivateJoinModal] = useState({ show: false, password: "", showPassword: false, error: "" });
  const [successModal, setSuccessModal] = useState({ show: false, message: "" });
  
  const [appliedCompetitions, setAppliedCompetitions] = useState(new Set());
  const rows = 12;

  const fetchUserApplications = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await apiRequest("/api/student/my-competitions", { page: 1, rows: 1000 }, "get", { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === "success" && res.data) {
        setAppliedCompetitions(new Set((res.data.items || []).map(app => app.id)));
      }
    } catch (e) { }
  }, []);

  const fetchCompetitions = useCallback(async (page = 1, tab, searchTerm, showFullLoader = false) => {
    if (showFullLoader) setLoading(true); else setListLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      let endpoint = tab === "certificates" ? "/api/student/competitions/my-certificates" : (tab === "my-competitions" ? "/api/student/my-competitions" : "/api/student/competitions");
      const res = await apiRequest(endpoint, { page, rows: parseInt(rows, 10), search: searchTerm }, "get", { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === "success" && res.data) {
        setItems(res.data.items || []);
        setPagination(res.data.pagination || {});
      } else { setItems([]); setPagination({}); }
    } catch (e) { setError(e?.message || "Failed to fetch data"); setItems([]); setPagination({}); } 
    finally { if (showFullLoader) setLoading(false); else setListLoading(false); setRefreshing(false); }
  }, [rows]);

  useEffect(() => { 
    fetchCompetitions(1, activeTab, search);
    if (activeTab === "my-competitions" || activeTab === "competitions") fetchUserApplications();
  }, [activeTab]); 

  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }
    const timeoutId = setTimeout(() => { fetchCompetitions(1, activeTab, search); }, 300);
    return () => clearTimeout(timeoutId);
  }, [search]); 

  const handleResetFilters = useCallback(() => setSearch(""), []);

  const handleCompetitionClick = (item) => {
    if (activeTab === "my-competitions") navigate(`/competitions/${item.id}`);
    else setModalItem(item);
  };

  const getCompetitionStatus = (competition) => {
    if (competition.status) return competition.status;
    const now = new Date();
    const startTime = new Date(`${competition.date}T${competition.time}`);
    const endTime = new Date(startTime.getTime() + (competition.duration * 60000));
    if (now < startTime) return "open";
    if (now >= startTime && now <= endTime) return "active";
    return "completed";
  };

  const joinCompetition = async (competitionId, password = null) => {
    setJoinLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await apiRequest("/api/student/competitions/join", { competition_id: competitionId, password }, "post", { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === "success") {
        await fetchUserApplications();
        setSuccessModal({ show: true, message: "Successfully applied to the competition! Your application is pending approval." });
        setJoinModal({ show: false, competition: null, password: "", showPassword: false });
      } else setError(res.message || "Failed to join competition");
    } catch (e) { setError(e?.message || "Failed to join competition"); } finally { setJoinLoading(false); }
  };

  const handleJoinCompetition = async (competition) => {
    if (competition.is_private) setJoinModal({ show: true, competition, password: "", showPassword: false });
    else await joinCompetition(competition.id);
  };

  const handleJoinWithPassword = () => { if (joinModal.password.trim()) joinCompetition(joinModal.competition.id, joinModal.password); };
  
  const handleJoinPrivateWithPassword = async () => {
    if (!privateJoinModal.password.trim() || privateJoinModal.password.length !== 6) {
       setPrivateJoinModal(prev => ({ ...prev, error: "Password must be exactly 6 characters" })); return;
    }
    setJoinLoading(true);
    setPrivateJoinModal(prev => ({ ...prev, error: "" }));
    try {
      const token = localStorage.getItem("token");
      const res = await apiRequest("/api/student/competitions/join-private", { password: privateJoinModal.password }, "post", { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === "success") {
        await fetchUserApplications();
        setSuccessModal({ show: true, message: `Successfully applied to "${res.data.competition.title}"!` });
        setPrivateJoinModal({ show: false, password: "", showPassword: false, error: "" });
      } else setPrivateJoinModal(prev => ({ ...prev, error: res.message }));
    } catch (e) { setPrivateJoinModal(prev => ({ ...prev, error: e?.response?.data?.message || "Failed to join." })); } finally { setJoinLoading(false); }
  };

  const handleSuccessAction = async () => {
    setSuccessModal({ show: false, message: "" });
    setActiveTab("my-competitions");
    await fetchUserApplications();
  };

  if (loading && !refreshing && items.length === 0) return <ModuleLoader title="Loading..." message="Fetching data..." spinnerSize="large" />;
  if (error) return <div className={styles.errorContainer}><p className={styles.errorMessage}>{error}</p><Button variant="primary" onClick={() => fetchCompetitions(1, activeTab)}>Retry</Button></div>;

  return (
    <div className={styles.competitionPage}>
      <div className={styles.competitionBackground}></div>
      <div className={styles.competitionContent}>
        
        <div className={styles.headerContainer}>
          <div className={styles.headerContent}>
            <h1>Competitions</h1>
            <div className={styles.subtitle}>
              {activeTab === "competitions" && "Discover and join coding competitions"}
              {activeTab === "my-competitions" && "Your joined competitions"}
              {activeTab === "certificates" && "Your achievements and certificates"}
            </div>
          </div>
          <div className={styles.headerActions}>
            <div className={styles.tabButtons}>
              <Button variant={activeTab === "competitions" ? "primary" : "outline"} onClick={() => setActiveTab("competitions")} hoverEffect="shine" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>Competitions</Button>
              <Button variant={activeTab === "my-competitions" ? "primary" : "outline"} onClick={() => setActiveTab("my-competitions")} hoverEffect="shine" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>My Competitions</Button>
              <Button variant={activeTab === "certificates" ? "primary" : "outline"} onClick={() => setActiveTab("certificates")} hoverEffect="shine" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>Certificates</Button>
            </div>
            <Button variant="outline" onClick={() => { setRefreshing(true); fetchCompetitions(pagination.current_page || 1, activeTab, search, true); }} disabled={loading} hoverEffect="standard">
              <span className={refreshing ? styles.spinning : ''}><IoIosRefresh /></span> Refresh
            </Button>
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.col}>
            <h3><FaFilter /> {activeTab === "certificates" ? "Search Certificates" : "Search Competitions"}</h3>
            <div className={styles.row}>
              <Input id="search" placeholder={activeTab === "certificates" ? "Search by competition name..." : "Search competitions..."} value={search} onChange={(e)=>setSearch(e.target.value)} />
              
              {activeTab !== "certificates" && (
                <Button 
                  variant="outline" 
                  onClick={() => setPrivateJoinModal({ show: true, password: "", showPassword: false, error: "" })}
                  hoverEffect="shine"
                >
                  <IoMdLock /> Join Private
                </Button>
              )}
              
              <Button onClick={handleResetFilters} variant="primary" hoverEffect="shine"><IoIosOptions /> Reset</Button>
            </div>
          </div>
        </div>

        <div className={styles.content}>
          <div className={styles.competitionsList}>
            <h2>
              {activeTab === "competitions" && "Available Competitions"}
              {activeTab === "my-competitions" && "My Competitions"}
              {activeTab === "certificates" && "My Certificates"}
            </h2>
            
            {listLoading ? (
              <ModuleLoader title="Loading..." message="Fetching data..." spinnerSize="large" />
            ) : (
              <>
                {activeTab === "competitions" && (
                  <AvailableCompetitionsSection 
                    items={items} 
                    onItemClick={handleCompetitionClick}
                    appliedCompetitions={appliedCompetitions}
                    getCompetitionStatus={getCompetitionStatus}
                  />
                )}
                {activeTab === "my-competitions" && (
                  <MyCompetitionsSection 
                    items={items} 
                    onItemClick={handleCompetitionClick}
                    appliedCompetitions={appliedCompetitions}
                    getCompetitionStatus={getCompetitionStatus}
                  />
                )}
                {activeTab === "certificates" && (
                  <CertificatesSection items={items} />
                )}
              </>
            )}
          </div>
        </div>

        <CompetitionDetailModal 
          modalItem={modalItem} 
          setModalItem={setModalItem} 
          activeTab={activeTab} 
          appliedCompetitions={appliedCompetitions} 
          getCompetitionStatus={getCompetitionStatus} 
          handleJoinCompetition={handleJoinCompetition} 
          joinLoading={joinLoading} 
        />

        <JoinPrivateModal 
          joinModal={joinModal} 
          setJoinModal={setJoinModal} 
          handleJoinWithPassword={handleJoinWithPassword} 
          joinLoading={joinLoading} 
        />

        <GeneralJoinPrivateModal 
          privateJoinModal={privateJoinModal} 
          setPrivateJoinModal={setPrivateJoinModal} 
          handleJoinPrivateWithPassword={handleJoinPrivateWithPassword} 
          joinLoading={joinLoading} 
        />

        <SuccessModal 
          successModal={successModal} 
          setSuccessModal={setSuccessModal} 
          onAction={handleSuccessAction} 
        />

      </div>
    </div>
  );
};

export default Competition;