import React, { useCallback, useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link, useOutletContext } from "react-router-dom";
import styles from "./CompetitionParticipants.module.scss";
import { apiRequest } from "../../utils/apiRequests";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import ModuleLoader from "../../components/common/ModuleLoader";
import Table from "../../components/common/Table";
import CertificateModal from "../../components/common/CertificateModal"; 
import { FaArrowLeft, FaUserCheck, FaUserTimes, FaFilePdf, FaCertificate } from "react-icons/fa";
import { IoMdPeople, IoMdCalendar, IoMdTime, IoMdLock } from "react-icons/io";
import { timeFormatting } from "../../utils/formUtils";
import { getStorageUrl } from "../../config/api";

const debounce = (func, delay) => {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => func.apply(this, args), delay);
  };
};

const CompetitionParticipants = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addNotification } = useOutletContext();
  
  const [competition, setCompetition] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [pendingSearch, setPendingSearch] = useState("");
  const [pendingSearchInput, setPendingSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [exportLoading, setExportLoading] = useState(false);

  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [certificateLoading, setCertificateLoading] = useState(false);

  const pendingParticipants = participants.filter(p => p.status === 'pending');
  const allParticipants = participants.filter(p => p.status === 'accepted');

  const sortedAcceptedParticipants = useMemo(() => {
    if (!competition) return allParticipants;
    
    if (competition.status === 'open') {
      return [...allParticipants].sort((a, b) => {
        const nameA = `${a.user?.profile?.first_name || ''} ${a.user?.profile?.last_name || ''}`.toLowerCase();
        const nameB = `${b.user?.profile?.first_name || ''} ${b.user?.profile?.last_name || ''}`.toLowerCase();
        return nameA.localeCompare(nameB);
      });
    }
    
    return [...allParticipants].sort((a, b) => {
      const scoreA = a.points || 0;
      const scoreB = b.points || 0;
      
      if (scoreA !== scoreB) return scoreB - scoreA;
      return (a.duration || 0) - (b.duration || 0);
    });
  }, [allParticipants, competition]);

  const getStatusColor = (status) => {
    switch (status) {
      case "open": return "var(--primary-color)";
      case "active": return "var(--info-color)";
      case "completed": return "var(--success-color)";
      case "cancelled": return "var(--error-color)";
      default: return "var(--secondary-text)";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "open": return "Open for Registration";
      case "active": return "Active";
      case "completed": return "Completed";
      case "cancelled": return "Cancelled";
      default: return "Unknown";
    }
  };

  const formatDuration = (duration) => {
    if (duration === 'Not started' || !duration) return duration;
    
    if (typeof duration === 'string' && duration.includes('.')) {
      const minutes = parseFloat(duration);
      if (minutes < 60) {
        return Math.round(minutes) + 'm';
      } else {
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = Math.round(minutes % 60);
        return hours + 'h ' + remainingMinutes + 'm';
      }
    }
    return duration;
  };

  const debouncedSearch = useCallback(debounce((value) => setSearch(value), 500), []);
  const debouncedPendingSearch = useCallback(debounce((value) => setPendingSearch(value), 500), []);

  const handleSearchChange = useCallback((e) => {
    const value = e.target.value;
    setSearchInput(value);
    debouncedSearch(value);
  }, [debouncedSearch]);

  const handlePendingSearchChange = useCallback((e) => {
    const value = e.target.value;
    setPendingSearchInput(value);
    debouncedPendingSearch(value);
  }, [debouncedPendingSearch]);

  useEffect(() => setSearchInput(search), [search]);
  useEffect(() => setPendingSearchInput(pendingSearch), [pendingSearch]);

  const fetchCompetition = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await apiRequest(
        `/api/student/competitions/${id}`,
        {},
        "get",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.status === 'success') {
        setCompetition(response.data);
      }
    } catch (err) {
      setError(err?.message || "Failed to fetch competition");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchParticipants = useCallback(async (searchValue = search, statusValue = statusFilter) => {
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (searchValue) params.append('search', searchValue);
      if (statusValue) params.append('status', statusValue);
      
      const response = await apiRequest(
        `/api/professor/competitions/${id}/participants/all?${params.toString()}`,
        null,
        "get",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.status === 'success') {
        setParticipants(response.data.items || []);
      }
    } catch (err) {
      setParticipants([]);
    }
  }, [id]);

  const fetchPendingParticipants = useCallback(async (searchValue = pendingSearch) => {
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (searchValue) params.append('search', searchValue);
      
      const response = await apiRequest(
        `/api/professor/competitions/${id}/participants/pending?${params.toString()}`,
        null,
        "get",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.status === 'success') {
        setParticipants(prev => {
          const nonPending = prev.filter(p => p.status !== 'pending');
          return [...nonPending, ...(response.data.items || [])];
        });
      }
    } catch (err) {}
  }, [id]);

  useEffect(() => {
    fetchCompetition();
    fetchParticipants();
  }, [fetchCompetition, fetchParticipants]);

  useEffect(() => {
    fetchParticipants(search, statusFilter);
  }, [search, statusFilter, fetchParticipants]);

  useEffect(() => {
    fetchPendingParticipants(pendingSearch);
  }, [pendingSearch, fetchPendingParticipants]);

  const handleParticipantAction = async (participantId, action) => {
    try {
      const token = localStorage.getItem("token");
      await apiRequest(
        `/api/professor/competitions/${id}/participants/${participantId}/${action}`,
        null,
        "post",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const actionText = action === 'accept' ? 'accepted' : action === 'reject' ? 'rejected' : action;
      addNotification("success", `Participant ${actionText} successfully!`);
      
      fetchParticipants();
      fetchPendingParticipants();
    } catch (err) {
      const actionText = action === 'accept' ? 'accepting' : action === 'reject' ? 'rejecting' : action;
      addNotification("error", `Failed to ${actionText} participant. Please try again.`);
    }
  };

  const handleExportPdf = async () => {
    try {
      setExportLoading(true);
      const token = localStorage.getItem("token");
      
      const response = await apiRequest(
        `/api/professor/competitions/${id}/participants/export-pdf`,
        null,
        "get",
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob',
        }
      );

      const blob = new Blob([response], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `participants_list_${competition?.title || 'competition'}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      addNotification("success", "Participants list exported successfully!");
    } catch (err) {
      addNotification("error", "Failed to export participants list.");
    } finally {
      setExportLoading(false);
    }
  };

  const handleCertificateClick = (participant) => {
    setSelectedParticipant(participant);
    setShowCertificateModal(true);
  };

  const handleCloseCertificateModal = () => {
    setShowCertificateModal(false);
    setSelectedParticipant(null);
  };

  const handleCertificateUpload = async (file) => {
    if (!file || !selectedParticipant) return;

    setCertificateLoading(true);
    try {
      const formData = new FormData();
      formData.append('certificate', file);
      
      const token = localStorage.getItem("token");
      const url = `/api/professor/competitions/${id}/participants/${selectedParticipant.id}/certificate`;

      await apiRequest(
        url,
        formData,
        "post",
        { 
            headers: { 
                Authorization: `Bearer ${token}`
            } 
        }
      );
      
      addNotification("success", "Certificate saved successfully!");
      handleCloseCertificateModal();
      fetchParticipants(); 
    } catch (err) {
      addNotification("error", err.message || "Failed to save certificate.");
    } finally {
        setCertificateLoading(false);
    }
  };

  const handleCertificateDelete = async () => {
    if (!selectedParticipant) return;

    if (!window.confirm("Are you sure you want to remove this certificate?")) {
        return;
    }

    setCertificateLoading(true);
    try {
        const token = localStorage.getItem("token");
        const url = `/api/professor/competitions/${id}/participants/${selectedParticipant.id}/certificate`;

        await apiRequest(
            url,
            null,
            "delete",
            { headers: { Authorization: `Bearer ${token}` } }
        );

        addNotification("success", "Certificate removed successfully!");
        handleCloseCertificateModal();
        fetchParticipants(); 
    } catch (err) {
        addNotification("error", err.message || "Failed to remove certificate.");
    } finally {
        setCertificateLoading(false);
    }
  };

  const columns = [
    {
      accessor: 'user',
      Header: 'Participant',
      Cell: ({ row }) => (
        <div className={styles.tableParticipantInfo}>
          <div className={styles.avatar}>{row.user?.profile?.first_name?.[0] || 'U'}</div>
          <div>
            <div className={styles.name}>{row.user?.profile?.first_name} {row.user?.profile?.last_name}</div>
            <div className={styles.email}>{row.user?.email}</div>
          </div>
        </div>
      )
    },
    {
      accessor: 'status',
      Header: 'Status',
      Cell: ({ row }) => <span className={`${styles.status} ${styles[row.status]}`}>{row.status}</span>
    },
    {
      accessor: 'applied_at',
      Header: 'Applied',
      Cell: ({ row }) => new Date(row.created_at).toLocaleDateString()
    },
    {
      accessor: 'actions',
      Header: 'Actions',
      Cell: ({ row }) => (
        <div className={styles.actions}>
          {row.status === 'pending' && (
            <>
              <Button variant="outline-success" size="sm" onClick={() => handleParticipantAction(row.id, 'accept')} hoverEffect="standard">
                <FaUserCheck /> Accept
              </Button>
              <Button variant="outline-error" size="sm" onClick={() => handleParticipantAction(row.id, 'decline')} hoverEffect="standard">
                <FaUserTimes /> Decline
              </Button>
            </>
          )}
          {row.status === 'accepted' && competition?.status === 'open' && (
            <Button variant="outline-error" size="sm" onClick={() => handleParticipantAction(row.id, 'remove')} hoverEffect="standard">
              <FaUserTimes /> Remove
            </Button>
          )}
          
          {competition?.status === 'completed' && row.status === 'accepted' && (
            <div className={styles.tooltipWrapper}>
                <Button 
                    variant={row.certificate ? "success" : "outline-primary"} 
                    size="sm" 
                    onClick={() => handleCertificateClick(row)} 
                    hoverEffect="standard"
                >
                    <FaCertificate />
                </Button>
                <span className={styles.tooltip}>
                    {row.certificate ? "Manage Certificate" : "Attach Certificate"}
                </span>
            </div>
          )}
        </div>
      )
    }
  ];

  if (loading) return <ModuleLoader title="Loading Competition Participants" message="Please wait while we load the competition participants data..."/>;

  if (error) {
    return (
      <div className={styles.error}>
        <h3>Error</h3>
        <p>{error}</p>
        <Button variant="primary" onClick={() => navigate('/competitions')}>Back to Competitions</Button>
      </div>
    );
  }

  const existingCertUrl = selectedParticipant?.certificate ? getStorageUrl(selectedParticipant.certificate) : null;

  return (
    <div className={styles.container}>
      <div className={styles.headerContainer}>
        <h2>Competition Participants</h2>
        <Button variant="outline" as={Link} to="/competitions" hoverEffect="shine">
          <FaArrowLeft /> Back to Competitions
        </Button>
      </div>

      <div className={styles.content}>
        <div className={styles.mainContent}>
          {competition && (
            <div className={styles.competitionInfo}>
              <div className={styles.posterSection}>
                {competition.poster_url || competition.poster ? (
                  <img src={competition.poster_url || competition.poster} alt={competition.title} className={styles.poster} />
                ) : (
                  <div className={styles.posterFallback}>{competition.title?.[0] || 'C'}</div>
                )}
              </div>

              <div className={styles.details}>
                <div className={styles.competitionHeader}>
                  <div className={styles.titleRow}><h1 className={styles.title}>Competition Participants</h1></div>
                  <div className={styles.meta}>
                    <span className={styles.status} style={{ color: getStatusColor(competition.status) }}>{getStatusText(competition.status)}</span>
                    <span className={styles.type}>
                      {competition.is_private ? <><IoMdLock /> Private</> : "Public"}
                    </span>
                  </div>
                </div>
                
                <h2>Competition Details</h2>
                <p className={styles.description}>{competition.description || 'No description provided.'}</p>
                
                <div className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <IoMdCalendar />
                    <div>
                      <span className={styles.label}>Date</span>
                      <span className={styles.value}>
                        {competition.date ? new Date(competition.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'TBD'}
                      </span>
                    </div>
                  </div>
                  <div className={styles.infoItem}>
                    <IoMdTime />
                    <div>
                      <span className={styles.label}>Time</span>
                      <span className={styles.value}>{competition.time ? timeFormatting.to12Hour(competition.time) : 'TBD'}</span>
                    </div>
                  </div>
                  <div className={styles.infoItem}>
                    <IoMdTime />
                    <div>
                      <span className={styles.label}>Duration</span>
                      <span className={styles.value}>{competition.duration ? `${competition.duration} minutes` : 'TBD'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className={styles.pendingSection}>
            <div className={styles.sectionHeader}>
              <h3>Pending Participants ({pendingParticipants.length})</h3>
              <p className={styles.sectionDescription}>Review and approve pending participant requests</p>
            </div>
            <div className={styles.formContent}>
              <div className={styles.pendingFilters}>
                <Input placeholder="Search pending participants..." value={pendingSearchInput} onChange={handlePendingSearchChange} />
              </div>
              {pendingParticipants.length > 0 ? (
                <Table columns={columns} data={pendingParticipants} emptyMessage="No pending participants" />
              ) : (
                <div className={styles.noParticipants}><p>No participants as of the moment.</p></div>
              )}
            </div>
          </div>

          <div className={styles.acceptedParticipantsSection}>
            <div className={styles.sectionHeader}>
              <h3><IoMdPeople /> Accepted Participants ({sortedAcceptedParticipants.length})</h3>
              <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={exportLoading || sortedAcceptedParticipants.length === 0} hoverEffect="shine">
                <FaFilePdf /> {exportLoading ? "Exporting..." : "Export List"}
              </Button>
            </div>

            <div className={styles.formContent}>
              <div className={styles.filters}>
                <Input placeholder="Search participants..." value={searchInput} onChange={handleSearchChange} />
              </div>
              {sortedAcceptedParticipants.length > 0 ? (
                <div className={styles.participantsList}>
                  {sortedAcceptedParticipants.map((participant, index) => {
                    const rank = index + 1;
                    const points = participant.points || 0;
                    const rawDuration = participant.duration || (competition?.status === 'open' ? 'Not started' : '0m');
                    const duration = formatDuration(rawDuration);
                    const displayName = participant.user?.profile?.first_name && participant.user?.profile?.last_name 
                      ? `${participant.user.profile.first_name} ${participant.user.profile.last_name}`
                      : participant.user?.email || 'Unknown User';
                    const email = participant.user?.email || '';
                    
                    const rankClass = rank === 1 ? styles.firstPlace : rank === 2 ? styles.secondPlace : rank === 3 ? styles.thirdPlace : '';
                    const isTopThree = rank <= 3 ? `${styles.topThree} ${rankClass}` : '';
                    
                    return (
                      <div key={participant.id || index} className={`${styles.participant} ${isTopThree}`}>
                        <div className={`${styles.participantRank} ${rankClass}`}>{rank}</div>
                        <div className={styles.participantInfo}>
                          <span className={styles.participantName}>{displayName}</span>
                          <span className={styles.participantEmail}>{email}</span>
                        </div>
                        <div className={styles.participantStats}>
                          <div className={styles.participantDuration}>
                            <span className={styles.durationLabel}>Time:</span>
                            <span className={styles.durationValue} data-state={duration === 'Not started' ? 'not-started' : 'normal'}>{duration}</span>
                          </div>
                          <div className={styles.participantScore}>
                            <span className={styles.scoreLabel}>Points:</span>
                            <span className={styles.scoreValue}>{points}</span>
                          </div>
                        </div>
                        <div className={styles.participantActions}>
                          {competition?.status === 'open' && (
                            <Button variant="outline-error" size="sm" onClick={() => handleParticipantAction(participant.id, 'remove')} hoverEffect="standard">
                              <FaUserTimes /> Remove
                            </Button>
                          )}
                          
                          {competition?.status === 'completed' && (
                            <div className={styles.tooltipWrapper}>
                                <Button 
                                    variant={participant.certificate ? "success" : "outline"} 
                                    size="sm" 
                                    onClick={() => handleCertificateClick(participant)} 
                                    hoverEffect="standard"
                                >
                                    <FaCertificate />
                                </Button>
                                <span className={styles.tooltip}>
                                    {participant.certificate ? "Manage Certificate" : "Attach Certificate"}
                                </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={styles.noParticipants}><p>No participants as of the moment.</p></div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CertificateModal 
        isOpen={showCertificateModal}
        onClose={handleCloseCertificateModal}
        onUpload={handleCertificateUpload}
        onRemove={handleCertificateDelete}
        isLoading={certificateLoading}
        participantName={selectedParticipant ? `${selectedParticipant.user?.profile?.first_name} ${selectedParticipant.user?.profile?.last_name}` : ''}
        existingCertificateUrl={existingCertUrl}
        addNotification={addNotification}
      />
    </div>
  );
};

export default CompetitionParticipants;