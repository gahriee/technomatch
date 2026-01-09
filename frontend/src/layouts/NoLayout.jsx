import React from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import SignupProgressBar from "../components/common/SignupProgressBar";
import { useMatch } from "../contexts/MatchContext";

const NoLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { activeMatch, hideMatchModal } = useMatch();
  // const isSignupPage = location.pathname.includes('/signup');

  // Auto-navigate to ranked lobby when a lobby is active or match request exists.
  // If there is NO active match, ensure we are not stuck in the lobby and allow queue modal on dashboard.
  React.useEffect(() => {
    const currentPath = window.location.pathname;

    if (activeMatch && (activeMatch.type === 'match_request' || activeMatch.type === 'lobby')) {
      // Don't redirect if we're already on ranked-lobby or ranked/match pages
      if (currentPath !== '/ranked-lobby' && !currentPath.startsWith('/ranked/match/')) {
        hideMatchModal?.();
        navigate('/ranked-lobby');
      }
      return;
    }

    // No active match: if user is on the lobby page, send them to dashboard so queue modal can show
    if (!activeMatch && currentPath === '/ranked-lobby') {
      navigate('/dashboard');
    }
  }, [activeMatch, navigate, hideMatchModal]);

  return (
    <div className="no-layout">
      <main>
        {/* {isSignupPage && <SignupProgressBar />} */}
        <Outlet />
      </main>
    </div>
  );
};

export default NoLayout;
