import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { routes } from "./routes";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider } from "./contexts/AuthContext";
import { ProfileProvider } from "./contexts/ProfileContext";
import { MatchProvider } from "./contexts/MatchContext";
import {ChangeProfileProvider} from "./contexts/ChangeProfileContext";
import { MatchSummaryProvider, useMatchSummary } from "./contexts/MatchSummaryContext";
import "./styles/main.scss";
import QuickMatchModal from "./components/QuickMatchModal";

const MatchContextWrapper = ({ children }) => {
  const { showMatchSummary } = useMatchSummary();
  return <MatchProvider showMatchSummary={showMatchSummary}>{children}</MatchProvider>;
};

const App = () => {
  return (
    <AuthProvider>
      <ChangeProfileProvider>
      <ProfileProvider>
        <ThemeProvider>
          <Router>
            <MatchSummaryProvider>
              <MatchContextWrapper>
                <Routes>
                  {routes.map((route, index) => (
                    <Route key={index} element={route.element} route={route}>
                      {route.children.map((childRoute, childIndex) => (
                        <Route
                          key={childIndex}
                          path={childRoute.path}
                          element={childRoute.element}
                        />
                      ))}
                    </Route>
                  ))}
                </Routes>
                <QuickMatchModal />
              </MatchContextWrapper>
            </MatchSummaryProvider>
          </Router>
        </ThemeProvider>
      </ProfileProvider>
      </ChangeProfileProvider>
    </AuthProvider>
  );
};

export default App;

