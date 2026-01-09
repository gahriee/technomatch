import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import GuestLayout from "./layouts/GuestLayout";
import AdminLayout from "./layouts/AdminLayout";
import StudentLayout from "./layouts/StudentLayout";
import ProfessorLayout from "./layouts/ProfessorLayout";
import NoLayout from "./layouts/NoLayout";
import NotFound from "./pages/NotFound";
import { Dashboard as AdminDashboard, ProblemList as AdminProblemList, CreateProblem as AdminCreateProblem, UpdateProblem as AdminUpdateProblem, UserList as AdminUserList, CreateUser as AdminCreateUser, UpdateUser as AdminUpdateUser, ChangeProfile} from "./pages/admin";
import { Dashboard as StudentDashboard, Leaderboard as StudentLeaderboard, Competition as StudentCompetition } from "./pages/student";
import { Dashboard as ProfessorDashboard, ProfessorProblemList, CreateProblem as ProfCreateProblem, UpdateProblem as ProfUpdateProblem, Leaderboard as ProfLeaderboard, CompetitionList as ProfessorCompetitionList } from "./pages/professor";
import { adminRoutes } from "./routes/adminRoutes";
import { studentRoutes } from "./routes/studentRoutes";
import { professorRoutes } from "./routes/professorRoutes";
import { guestRoutes } from "./routes/guestRoutes";
import { nolayoutRoutes } from "./routes/nolayoutRoutes";
import Home from "./pages/Home";
import { useAuth } from "./contexts/AuthContext";

const SmartDashboard = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
      return <AdminDashboard />;
    case "student":
      return <StudentDashboard />;
    case "professor":
      return <ProfessorDashboard />;
    default:
      return <Navigate to="/login" replace />;
  }
};

const SmartLayout = ({ children }) => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
      return <AdminLayout>{children}</AdminLayout>;
    case "student":
      return <StudentLayout>{children}</StudentLayout>;
    case "professor":
      return <ProfessorLayout>{children}</ProfessorLayout>;
    default:
      return <Navigate to="/login" replace />;
  }
};

const SmartProblemList = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
      return <AdminProblemList />;
    case "professor":
      return <ProfessorProblemList />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};

const SmartProblemCreate = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
      return <AdminCreateProblem />;
    case "professor":
      return <ProfCreateProblem />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};

const SmartProblemUpdate = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
      return <AdminUpdateProblem />;
    case "professor":
      return <ProfUpdateProblem />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};

const SmartLeaderboard = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "student":
      return <StudentLeaderboard />;
    case "professor":
      return <ProfLeaderboard />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};

const SmartUserList = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
    case "professor":
      return <AdminUserList />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};

const SmartCreateUser = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
    case "professor":
      return <AdminCreateUser />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};
const SmartChangeProfile= () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
    case "professor":
    case "student":
      return <ChangeProfile />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};
const SmartUpdateUser = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "admin":
    case "professor":
      return <AdminUpdateUser />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};

const SmartCompetition = () => {
  const { userRole } = useAuth();
  
  switch (userRole) {
    case "student":
      return <StudentCompetition />;
    case "professor":
      return <ProfessorCompetitionList />;
    default:
      return <Navigate to="/dashboard" replace />;
  }
};

const RequireAuth = ({ allowedRoles, children }) => {
  const { token, userRole } = useAuth();
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

export const routes = [
  {
    path: "/",
    element: <GuestLayout />,
    children: [{ path: "/", element: <Home /> }],
  },
  {
    element: <NoLayout />,
    children: [{ path: "*", element: <NotFound /> }],
  },
  {
    element: <GuestLayout />,
    children: guestRoutes,
  },
  {
    element: (
      <RequireAuth allowedRoles={["admin", "student", "professor"]}>
        <SmartLayout>
          <Outlet />
        </SmartLayout>
      </RequireAuth>
    ),
    children: [
      { path: "/dashboard", element: <SmartDashboard /> },
      { path: "/problems", element: <SmartProblemList /> },
      { path: "/profile/:id", element: <SmartChangeProfile /> },
      { path: "/problems/create", element: <SmartProblemCreate /> },
      { path: "/problems/update/:id", element: <SmartProblemUpdate /> },
      { path: "/leaderboard", element: <SmartLeaderboard /> },
      { path: "/users", element: <SmartUserList /> },
      { path: "/users/create", element: <SmartCreateUser /> },
      { path: "/users/update/:id", element: <SmartUpdateUser /> },
      { path: "/competitions", element: <SmartCompetition /> },
    ],
  },
  {
    element: (
      <RequireAuth allowedRoles={["student"]}>
        <StudentLayout />
      </RequireAuth>
    ),
    children: studentRoutes,
  },
  {
    element: (
      <RequireAuth allowedRoles={["professor"]}>
        <ProfessorLayout />
      </RequireAuth>
    ),
    children: professorRoutes,
  },
  {
    element: (
      <RequireAuth allowedRoles={["admin"]}>
        <AdminLayout />
      </RequireAuth>
    ),
    children: adminRoutes,
  },
  {
    element: <NoLayout />,
    children: nolayoutRoutes,
  },
];
