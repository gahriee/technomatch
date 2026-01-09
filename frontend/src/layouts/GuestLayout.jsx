import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import GuestNavBar from "../components/GuestNavBar";
import SignupProgressBar from "../components/common/SignupProgressBar";

const GuestLayout = () => {
  const location = useLocation();
  const isSignupPage = location.pathname.includes('/signup');

  return (
    <div className="guest-layout">
      <GuestNavBar />
      {isSignupPage && <SignupProgressBar />}
      <main>
        <Outlet />
      </main>
    </div>
  );
};

export default GuestLayout;
