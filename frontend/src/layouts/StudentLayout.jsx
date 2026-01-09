import React from "react";
import { Outlet } from "react-router-dom";
import StudentTopBar from "../components/StudentTopBar";
import Spinner from "../components/common/Spinner";
import { useProfile } from "../contexts/ProfileContext";
import styles from "./StudentLayout.module.scss";
import StudentOnboardingModal from "../components/StudentOnboardingModal";

const StudentLayout = () => {
  const { profileData, isLoadingProfile, refreshProfile } = useProfile();

  const handleOnboardingComplete = () => {
    if (refreshProfile) {
      refreshProfile();
    } else {
      window.location.reload();
    }
  };

  if (isLoadingProfile) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  const showOnboarding = profileData?.needsOnboarding;

  return (
    <div className={`student-layout ${showOnboarding ? styles.pageBlurred : ''}`}>
      <StudentTopBar />
      <div className="layout-container">
        <main>
          <Outlet />
        </main>
      </div>

      <StudentOnboardingModal
        isOpen={!!showOnboarding}
        onClose={() => {}} 
        onSuccess={handleOnboardingComplete}
      />
    </div>
  );
};

export default StudentLayout;