"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { MemberSessionUser } from "@/lib/auth/member-jwt";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  domain_not_allowed:
    "Only @vishnu.edu.in Google accounts can sign in. Please pick your college email address.",
  email_unverified:
    "Your Google email address needs to be verified before signing in.",
  account_disabled:
    "Your account access has been disabled by an administrator.",
  access_denied:
    "Sign-in was cancelled. Click Login and choose your @vishnu.edu.in Google account.",
  invalid_state: "Your login check expired. Please click Login to try again.",
  oauth_not_configured:
    "Google sign-in or database settings are missing on the server.",
  oauth_token_failed: "Google sign-in could not be completed. Please try again.",
  oauth_profile_failed: "Unable to read your Google profile. Please try again.",
  oauth_failed: "Sign-in failed. Please try again.",
};

interface AuthContextValue {
  user: MemberSessionUser | null;
  loading: boolean;
  loggingOut: boolean;
  authError: string | null;
  clearAuthError: () => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  loggingOut: false,
  authError: null,
  clearAuthError: () => {},
  refresh: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<MemberSessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: MemberSessionUser | null;
      };
      setUser(data.authenticated && data.user ? data.user : null);
      // Pages kept by the browser still show the details from before
      router.refresh();
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const errorCode = params.get("auth_error");
    if (errorCode) {
      const msg = AUTH_ERROR_MESSAGES[errorCode] ?? AUTH_ERROR_MESSAGES.oauth_failed;
      params.delete("auth_error");
      const cleanQuery = params.toString();
      const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${window.location.hash}`;
      window.history.replaceState({}, "", cleanUrl);
      Promise.resolve().then(() => {
        if (active) setAuthError(msg);
      });
    }

    fetch("/api/auth/me", {
      method: "GET",
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as {
          authenticated?: boolean;
          user?: MemberSessionUser | null;
        };
        return data.authenticated && data.user ? data.user : null;
      })
      .catch(() => null)
      .then((nextUser) => {
        if (!active) return;
        setUser(nextUser);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const logout = useCallback(async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });
    } finally {
      setUser(null);
      setLoggingOut(false);
      router.refresh();
    }
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ user, loading, loggingOut, authError, clearAuthError, refresh, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
