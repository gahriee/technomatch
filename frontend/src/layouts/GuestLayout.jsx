import React from "react";
import { Outlet } from "react-router-dom";

const GuestLayout = () => {
  return (
    <div className="guest-layout">
      <main>
        <Outlet />
      </main>
    </div>
  );
};

export default GuestLayout;
