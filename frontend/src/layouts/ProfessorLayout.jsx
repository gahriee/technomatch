import React from "react";
import { Outlet } from "react-router-dom";

const ProfessorLayout = () => {
  return (
    <div className="professor-layout">
      <main>
        <Outlet />
      </main>
    </div>
  );
};

export default ProfessorLayout;
