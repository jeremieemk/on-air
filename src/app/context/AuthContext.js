"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { clearTokens, refreshAccessToken } from "../utils/spotifyAuth";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let refreshTimer;

    const redirectHome = () => {
      if (window.location.pathname !== "/") window.location.href = "/";
    };

    // Refresh one minute before the access token expires (they last one hour)
    const scheduleRefresh = () => {
      const expiresAt = Number(localStorage.getItem("spotify_token_expires_at"));
      const delay = Math.max(expiresAt - Date.now() - 60_000, 0);
      refreshTimer = setTimeout(refresh, delay);
    };

    const refresh = async () => {
      try {
        const { clientId } = await (await fetch("/api/auth")).json();
        setToken(await refreshAccessToken(clientId));
        scheduleRefresh();
      } catch {
        clearTokens();
        setToken("");
        redirectHome();
      }
    };

    const initializeAuth = async () => {
      const storedToken = localStorage.getItem("spotify_access_token");
      const expiresAt = Number(localStorage.getItem("spotify_token_expires_at"));
      if (storedToken && expiresAt > Date.now() + 60_000) {
        setToken(storedToken);
        scheduleRefresh();
      } else if (localStorage.getItem("spotify_refresh_token")) {
        await refresh();
      } else {
        clearTokens();
        redirectHome();
      }
      setIsLoading(false);
    };

    initializeAuth();
    return () => clearTimeout(refreshTimer);
  }, []);

  const logout = () => {
    clearTokens();
    setToken("");
    window.location.href = "/";
  };

  const value = {
    token,
    setToken,
    isLoading,
    isAuthenticated: !!token,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
