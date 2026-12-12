import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, setUnauthorizedHandler } from "../services/api";
import { tokenStorage } from "../services/tokenStorage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [restoreError, setRestoreError] = useState("");

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(undefined);
  }, []);

  useEffect(() => {
    let active = true;

    async function restore() {
      try {
        const accessToken = await tokenStorage.getAccessToken();
        const refreshToken = await tokenStorage.getRefreshToken();
        if (!accessToken && !refreshToken) return;
        const result = await apiRequest("/auth/me");
        if (active) setUser(result.user);
      } catch (error) {
        if (active) {
          setUser(null);
          if (error.status === 401 || error.status === 403) {
            try {
              await tokenStorage.clear();
            } catch (storageError) {
              setRestoreError(storageError.message);
            }
            setSessionExpired(true);
          } else {
            setRestoreError(error.message);
          }
        }
      } finally {
        if (active) setIsRestoring(false);
      }
    }

    restore();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: { email: email.trim(), password },
      authenticated: false,
      retryUnauthorized: false,
    });
    if (result.pendingApproval) {
      const error = new Error(result.message || "Your account is awaiting approval.");
      error.code = "ACCOUNT_PENDING";
      throw error;
    }
    if (!result.accessToken || !result.refreshToken || !result.user) {
      throw new Error("The server returned an incomplete sign-in response.");
    }
    await tokenStorage.setTokens(result);
    setSessionExpired(false);
    setRestoreError("");
    setUser(result.user);
  }, []);

  const signOut = useCallback(async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    let logoutError;
    try {
      if (refreshToken) {
        await apiRequest("/auth/logout", {
          method: "POST",
          body: { refreshToken },
          authenticated: false,
        });
      }
    } catch (error) {
      logoutError = error;
    } finally {
      try {
        await tokenStorage.clear();
      } finally {
        setUser(null);
        setSessionExpired(false);
      }
    }
    if (logoutError) throw logoutError;
  }, []);

  const value = useMemo(() => ({
    user,
    isRestoring,
    sessionExpired,
    restoreError,
    signIn,
    signOut,
  }), [user, isRestoring, sessionExpired, restoreError, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider.");
  return value;
}
