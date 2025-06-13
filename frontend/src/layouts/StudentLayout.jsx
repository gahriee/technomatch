import React from "react";
import { Outlet } from "react-router-dom";

const StudentLayout = () => {
  return (
    <div className="student-layout">
      <main>
        <Outlet />
      </main>
    </div>
  );
};
export default StudentLayout;
