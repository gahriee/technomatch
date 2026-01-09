// src/routes/guestRoutes.jsx
import React from "react";
import Login from "../pages/auth/Login";
import { ProgressiveGame, RankedLobby, RankedMatch, CompetitionMatch } from "../pages/student";
// import SignUpCredentials from "../pages/auth/SignUpCredentials";
// import SignUpInformation from "../pages/auth/SignUpInformation";
// import SignUpVerifyEmail from "../pages/auth/SignUpVerifyEmail";
// import SignUpCompleted from "../pages/auth/SignUpCompleted";

export const nolayoutRoutes = [
  // No layout routes go here
  { path: "/login", element: <Login /> },
  
  // { path: "/signup/credentials", element: <SignUpCredentials /> },
  // { path: "/signup/information", element: <SignUpInformation /> },
  // { path: "/signup/verify-email", element: <SignUpVerifyEmail /> },
  // { path: "/signup/completed", element: <SignUpCompleted /> },

  { path: "/progressive/game/:id", element: <ProgressiveGame /> },
  { path: "/ranked-lobby", element: <RankedLobby /> },
  { path: "/ranked/match/:lobbyId", element: <RankedMatch /> },
  { path: "/competition-match/:id", element: <CompetitionMatch /> },
];
