// src/routes/professorRoutes.jsx
import React from "react";
import { CreateCompetition, UpdateCompetition, CompetitionParticipants } from "../pages/professor";

export const professorRoutes = [
  { path: "/competitions/create", element: <CreateCompetition /> },
  { path: "/competitions/update/:id", element: <UpdateCompetition /> },
  { path: "/competitions/:id/participants", element: <CompetitionParticipants /> },
];
  