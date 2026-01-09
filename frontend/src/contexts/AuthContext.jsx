import React, { createContext, useState, useEffect, useContext } from "react";
import axios from "axios";
import { apiRequest } from "../utils/apiRequests";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [username, setUsername] = useState(
    localStorage.getItem("username") || ""
  );
  const [userRole, setUserRole] = useState(
    localStorage.getItem("role") || "guest"
  );
  const [userId, setUserId] = useState(localStorage.getItem("user_id") || null);

  useEffect(() => {
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
    };
  }, [token]);

  useEffect(() => {
    if (token) {
      apiRequest("/api/user", {}, 'get')
        .then((data) => {
          const role = data?.data?.role;
          const id = data?.data?.id;
          const uname = data?.data?.profile?.username ?? '';
          setUserRole(role);
          setUsername(uname);
          setUserId(id);
          localStorage.setItem("username", uname);
          localStorage.setItem("role", role);
          localStorage.setItem("user_id", id);
        })
        .catch((error) => {
          handleLogout();
        });
    }
  }, [token]);

  const login = (newToken, username, role, userIdParam) => {
    setToken(newToken);
    setUsername(username);
    setUserRole(role);
    setUserId(userIdParam);
    localStorage.setItem("username", username);
    localStorage.setItem("token", newToken);
    localStorage.setItem("role", role);
    localStorage.setItem("user_id", userIdParam);
  };

  const handleLogout = () => {
    apiRequest("/api/logout", {}, 'post')
      .finally(() => {
        setToken(null);
        setUsername("");
        setUserRole("guest");
        setUserId(null);
        localStorage.removeItem("username");
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("user_id");
      });
  };

  const isAuthenticated = Boolean(token);
  const userHasRole = (roles) => Array.isArray(roles) ? roles.includes(userRole) : userRole === roles;

  return (
    <AuthContext.Provider
      value={{
        token,
        username,
        userRole,
        login,
        logout: handleLogout,
        userId,
        isAuthenticated,
        userHasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
