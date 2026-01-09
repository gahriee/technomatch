// src/routes/studentRoutes.jsx
import React from "react";
import { Dashboard, Progressive, RecentMatch, CompetitionDetail } from "../pages/student";
import PostMatch from "../pages/student/PostMatch";

export const studentRoutes = [
  { path: "/dashboard", element: <Dashboard /> },
  { path: "/progressive", element: <Progressive /> },
  { path: "/recent-matches", element: <RecentMatch /> },
  { path: "/competitions/:id", element: <CompetitionDetail /> },
  { path: "/post-match", element: <PostMatch /> },
];
