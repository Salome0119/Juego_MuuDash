import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ApiError,
  api,
  AuthResponse,
  AuthUser,
  EconomyPayload,
} from '../services/api';
import { clearSession, loadSession, saveSession } from '../services/session';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  unlockLevel: (level: number) => Promise<void>;
  saveEconomy: (economy: EconomyPayload) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const SAVE_DEBOUNCE_MS = 600;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const tokenRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingEconomyRef = useRef<EconomyPayload | null>(null);

  const clearSaveTimer = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const restore = async () => {
      const stored = await loadSession();
      if (!stored) {
        if (active) {
          setLoading(false);
        }
        return;
      }

      const { token: storedToken, ...storedUser } = stored;
      tokenRef.current = storedToken;
      if (active) {
        setToken(storedToken);
        setUser(storedUser);
      }

      try {
        const { user: fresh } = await api.me(storedToken);
        if (!active) {
          return;
        }
        setUser(fresh);
        await saveSession(storedToken, fresh);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          await clearSession();
          tokenRef.current = null;
          if (active) {
            setToken(null);
            setUser(null);
          }
        }
        // Error de red: mantenemos la sesión optimista guardada.
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    restore();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => clearSaveTimer, [clearSaveTimer]);

  const applyAuth = useCallback(async (response: AuthResponse) => {
    tokenRef.current = response.token;
    setToken(response.token);
    setUser(response.user);
    await saveSession(response.token, response.user);
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      const response = await api.login(username, password);
      await applyAuth(response);
    },
    [applyAuth]
  );

  const register = useCallback(
    async (username: string, password: string) => {
      const response = await api.register(username, password);
      await applyAuth(response);
    },
    [applyAuth]
  );

  const logout = useCallback(async () => {
    clearSaveTimer();
    pendingEconomyRef.current = null;
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    await clearSession();
  }, [clearSaveTimer]);

  const unlockLevel = useCallback(async (level: number) => {
    const currentToken = tokenRef.current;
    if (!currentToken) {
      return;
    }
    try {
      const { user: updated } = await api.unlock(currentToken, level);
      setUser(updated);
      await saveSession(currentToken, updated);
    } catch {
      // Sin conexión: se reintenta al desbloquear el siguiente nivel.
    }
  }, []);

  const saveEconomy = useCallback((economy: EconomyPayload) => {
    setUser((previous) =>
      previous
        ? {
            ...previous,
            coins: economy.coins,
            weapons: economy.ownedWeaponIndices,
            equippedWeapon: economy.equippedWeapon,
          }
        : previous
    );

    const currentToken = tokenRef.current;
    if (!currentToken) {
      return;
    }

    pendingEconomyRef.current = economy;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(async () => {
      const payload = pendingEconomyRef.current;
      saveTimerRef.current = null;
      if (!payload) {
        return;
      }
      try {
        const { user: updated } = await api.saveEconomy(currentToken, payload);
        setUser(updated);
        await saveSession(currentToken, updated);
      } catch {
        // Sin conexión: el próximo cambio reintenta el guardado.
      }
    }, SAVE_DEBOUNCE_MS);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      logout,
      unlockLevel,
      saveEconomy,
    }),
    [user, token, loading, login, register, logout, unlockLevel, saveEconomy]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};
