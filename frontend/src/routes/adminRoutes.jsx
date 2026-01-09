import React from "react";
import { Dashboard, StaffList, CreateStaff, UpdateStaff, UserList, CreateUser, UpdateUser, ProblemList, 
  CreateProblem, UpdateProblem, RankList, CreateRank, UpdateRank, SeasonList, CreateSeason, UpdateSeason, AuditLogs } 
  from "../pages/admin";


export const adminRoutes = [
  { path: "/dashboard", element: <Dashboard /> },

  { path: "/staff", element: <StaffList />},
  { path: "/staff/create", element: <CreateStaff />},
  { path: "/staff/update/:id", element: <UpdateStaff />},



  { path: "/ranks", element: <RankList />},
  { path: "/ranks/create", element: <CreateRank />},
  { path: "/ranks/update/:id", element: <UpdateRank />},

  { path: "/seasons", element: <SeasonList />},
  { path: "/seasons/create", element: <CreateSeason />},
  { path: "/seasons/update/:id", element: <UpdateSeason />},

  { path: "/audit-logs", element: <AuditLogs />},

];
