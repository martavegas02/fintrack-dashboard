"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { API_URL } from "@/lib/api";

type User = {
  id: number;
  email: string;
};

type AuthContextValue = {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginGoogle: (credential: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const persistSession = (nextUser: User, nextToken: string) => {
    window.localStorage.setItem("fintrack_token", nextToken);
    window.localStorage.setItem("fintrack_user", JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };

  useEffect(() => {
    const savedToken = window.localStorage.getItem("fintrack_token");
    const savedUser = window.localStorage.getItem("fintrack_user");

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }

    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ username: email, password }),
    });

    if (!response.ok) {
      throw new Error("Credenciales inválidas");
    }

    const data = await response.json();
    const nextUser = { id: 1, email };
    persistSession(nextUser, data.access_token);
  };

  const loginGoogle = async (credential: string) => {
    const response = await fetch(`${API_URL}/auth/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ credential }),
    });

    if (!response.ok) {
      throw new Error("No se pudo iniciar sesión con Google");
    }

    const data = await response.json();
    const nextUser = data.user as User;
    persistSession(nextUser, data.access_token);
  };

  const logout = () => {
    window.localStorage.removeItem("fintrack_token");
    window.localStorage.removeItem("fintrack_user");
    setToken(null);
    setUser(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, loading, login, loginGoogle, logout }),
    [user, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }

  return context;
}
