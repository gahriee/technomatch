import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import styles from "./CompetitionDetail.module.scss";
import { apiRequest } from "../../utils/apiRequests";
import ModuleLoader from "../../components/common/ModuleLoader";
import Button from "../../components/common/Button";
import ConfirmationModal from "../../components/common/ConfirmationModal";
import { IoMdArrowBack, IoMdPeople, IoMdTime, IoMdCalendar, IoMdLock } from "react-icons/io";
import { FaTrophy } from "react-icons/fa";
import { timeFormatting } from "../../utils/formUtils";

const CompetitionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [competition, setCompetition] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [participantStatus, setParticipantStatus] = useState(null);
  const [userFinished, setUserFinished] = useState(false);
  const [showFullscreenModal, setShowFullscreenModal] = useState(false);
  const [isRequestingFullscreen, setIsRequestingFullscreen] = useState(false);

  const fetchCompetitionDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");
      
      const competitionRes = await apiRequest(
        `/api/student/competitions/${id}`,
        {},
        "get",
        { headers: { Authorization: `Bearer ${token}` } }
      );

       if (competitionRes.status === "success") {
         setCompetition(competitionRes.data);
         setParticipantStatus(competitionRes.data.participant_status || null);
         
         const userHistoryRes = await apiRequest(
           `/api/student/competitions/${id}/user-history`,
           {},
           "get",
           { headers: { Authorization: `Bearer ${token}` } }
         );
         
         if (userHistoryRes.status === "success" && userHistoryRes.data?.finished_at) {
           setUserFinished(true);
         }
         
         const participantsRes = await apiRequest(
           `/api/student/competitions/${id}/participants`,
           {},
           "get",
           { headers: { Authorization: `Bearer ${token}` } }
         );
         
         if (participantsRes.status === "success") {
           setParticipants(participantsRes.data || []);
         }
       } else {
        setError(competitionRes.message || "Failed to fetch competition details");
      }
    } catch (e) {
      setError(e?.message || "Failed to fetch competition details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!competition?.date || !competition?.time) {
      setTimeLeft(null);
      return;
    }

    const updateTimer = () => {
      const now = new Date();
      const dateOnly = competition.date.includes('T') ? competition.date.split('T')[0] : competition.date;
      let competitionDateTime = new Date(`${dateOnly}T${competition.time}`);
      
      if (isNaN(competitionDateTime.getTime())) {
        competitionDateTime = new Date(`${dateOnly}T${competition.time}:00`);
      }
      
      if (isNaN(competitionDateTime.getTime())) {
        const [year, month, day] = dateOnly.split('-');
        const [hour, minute] = competition.time.split(':');
        competitionDateTime = new Date(year, month - 1, day, hour, minute);
      }

      if (isNaN(competitionDateTime.getTime())) {
        setTimeLeft(null);
        return;
      }

      const timeDiff = competitionDateTime.getTime() - now.getTime();

      if (timeDiff > 0) {
        const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);

        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft(null);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [competition]);

  useEffect(() => {
    fetchCompetitionDetails();
  }, [fetchCompetitionDetails]);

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

  const formatTimeLeft = (timeLeft) => {
    if (!timeLeft) return "Competition has started";
    
    const parts = [];
    if (timeLeft.days > 0) parts.push(`${timeLeft.days}d`);
    if (timeLeft.hours > 0) parts.push(`${timeLeft.hours}h`);
    if (timeLeft.minutes > 0) parts.push(`${timeLeft.minutes}m`);
    if (timeLeft.seconds > 0) parts.push(`${timeLeft.seconds}s`);
    
    return parts.join(" ");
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

  const requestFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen();
      return true;
    } catch (err) {
      return false;
    }
  };

  const handleStartCompetition = () => {
    setShowFullscreenModal(true);
  };

  const handleConfirmFullscreen = async () => {
    setIsRequestingFullscreen(true);
    const granted = await requestFullscreen();
    setIsRequestingFullscreen(false);

    if (!granted) {
      setShowFullscreenModal(false);
      return;
    }

    setShowFullscreenModal(false);
    navigate(`/competition-match/${id}`);
  };

  const handleCancelFullscreen = () => {
    setShowFullscreenModal(false);
  };

  if (loading) {
    return <ModuleLoader title="Loading competition details..." message="Fetching competition information and participants" spinnerSize="large" />;
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorContent}>
          <h2>Error</h2>
          <p>{error}</p>
          <Button variant="outline" hoverEffect="shine" onClick={() => navigate("/competitions")}>
            <IoMdArrowBack />
            Back to Competitions
          </Button>
        </div>
      </div>
    );
  }

  if (!competition) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorContent}>
          <h2>Competition Not Found</h2>
          <p>The competition you're looking for doesn't exist or you don't have access to it.</p>
          <Button variant="outline" onClick={() => navigate("/competitions")}>
            <IoMdArrowBack />
            Back to Competitions
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <ConfirmationModal
        isOpen={showFullscreenModal}
        title="Fullscreen Required"
        icon={<FaTrophy />}
        confirmText="Enter Fullscreen"
        cancelText="Cancel"
        onConfirm={handleConfirmFullscreen}
        onCancel={handleCancelFullscreen}
        isLoading={isRequestingFullscreen}
      >
        <p>Competition requires fullscreen for fair play and an optimal experience.</p>
        <p>Continuing will switch your browser to fullscreen mode.</p>
      </ConfirmationModal>

      <div className={styles.content}>
        <div className={styles.header}>
          <Button 
            variant="outline" 
            onClick={() => navigate("/competitions")}
          >
            <IoMdArrowBack />
            Back to Competitions
          </Button>
        </div>
        <div className={styles.mainContent}>
          <div className={styles.competitionInfo}>
            <div className={styles.posterSection}>
              {competition.poster_url || competition.poster ? (
                <img 
                  src={competition.poster_url || competition.poster} 
                  alt={competition.title}
                  className={styles.poster}
                />
              ) : (
                <div className={styles.posterFallback}>
                  {competition.title?.[0] || 'C'}
                </div>
              )}
            </div>

            <div className={styles.details}>
               <div className={styles.competitionHeader}>
                 <div className={styles.titleRow}>
                   <h1 className={styles.title}>{competition.title}</h1>
                   {participantStatus === "pending" && (
                     <div className={styles.pendingBadge}>
                       <span className={styles.pendingText}>Pending Application</span>
                     </div>
                   )}
                 </div>
                 <div className={styles.meta}>
                   <span 
                     className={styles.status}
                     style={{ color: getStatusColor(competition.status) }}
                   >
                     {getStatusText(competition.status)}
                   </span>
                   <span className={styles.type}>
                     {competition.is_private ? (
                       <>
                         <IoMdLock />
                         Private
                       </>
                     ) : (
                       "Public"
                     )}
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
                      {new Date(competition.date).toLocaleDateString(undefined, { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </span>
                  </div>
                </div>
                
                <div className={styles.infoItem}>
                  <IoMdTime />
                  <div>
                    <span className={styles.label}>Time</span>
                    <span className={styles.value}>
                      {timeFormatting.to12Hour(competition.time)}
                    </span>
                  </div>
                </div>
                
                <div className={styles.infoItem}>
                  <IoMdTime />
                  <div>
                    <span className={styles.label}>Duration</span>
                    <span className={styles.value}>
                      {competition.duration ? `${competition.duration} minutes` : 'TBD'}
                    </span>
                  </div>
                </div>
              </div>

               <div className={styles.competitionActions}>
                 <Button
                   variant="primary"
                   hoverEffect="shine"
                   disabled={competition.status === "open" && timeLeft !== null || userFinished}
                   onClick={competition.status === "active" && !userFinished ? handleStartCompetition : undefined}
                   className={styles.startButton}
                 >
                   {(() => {
                     if (userFinished) {
                       return "Competition Completed";
                     }
                     
                     return timeLeft ? formatTimeLeft(timeLeft) : 
                            competition.status === "active" ? "Start Competition" :
                            competition.status === "completed" ? "Competition Completed" :
                            "Start Competition";
                   })()}
                 </Button>
               </div>

            </div>
          </div>


           <div className={styles.participantsSection}>
             <h3>
               <IoMdPeople />
               Participants ({participants.length})
             </h3>
             {participants.length > 0 ? (
               <div className={styles.participantsList}>
                 {participants.map((participant, index) => {
                   const rank = index + 1;
                   
                   const points = participant.points || 0;
                   const rawDuration = participant.duration || (competition?.status === 'open' ? 'Not started' : '0m');
                   const duration = formatDuration(rawDuration);
                   const displayName = participant.user?.display_name || participant.user?.email || 'Unknown User';
                   
                   // Determine rank class for styling
                   const rankClass = rank === 1 ? styles.firstPlace : rank === 2 ? styles.secondPlace : rank === 3 ? styles.thirdPlace : '';
                   const isTopThree = rank <= 3 ? `${styles.topThree} ${rankClass}` : '';
                   
                   return (
                     <div key={participant.id || index} className={`${styles.participant} ${isTopThree}`}>
                       <div className={`${styles.participantRank} ${rankClass}`}>
                         {rank}
                       </div>
                       <div className={styles.participantInfo}>
                         <span className={styles.participantName}>
                           {displayName}
                         </span>
                       </div>
                       <div className={styles.participantStats}>
                         <div className={styles.participantDuration}>
                           <span className={styles.durationLabel}>Time:</span>
                           <span 
                             className={styles.durationValue}
                             data-state={duration === 'Not started' ? 'not-started' : 'normal'}
                           >
                             {duration}
                           </span>
                         </div>
                         <div className={styles.participantScore}>
                           <span className={styles.scoreLabel}>Points:</span>
                           <span className={styles.scoreValue}>{points}</span>
                         </div>
                       </div>
                     </div>
                   );
                 })}
               </div>
             ) : (
               <div className={styles.noParticipants}>
                 <p>No participants as of the moment.</p>
               </div>
             )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default CompetitionDetail;