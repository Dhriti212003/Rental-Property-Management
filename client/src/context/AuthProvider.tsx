import { useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "./auth-context";
import {
  loginRequest,
  logoutRequest,
  meRequest,
  registerRequest,
} from "../services/auth";
import type { AuthUser } from "../types/auth";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    const restoreSession = async () => {
      try {
        const data = await meRequest();
        if (isActive) setUser(data.user);
      } catch {
        if (isActive) setUser(null);
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    restoreSession();

    return () => {
      isActive = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const data = await loginRequest({ email, password });
    setUser(data.user);
  };

  const register = async (name: string, email: string, password: string) => {
    await registerRequest({ name, email, password });
    const data = await loginRequest({ email, password });
    setUser(data.user);
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
