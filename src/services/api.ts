import { NativeModules, Platform } from 'react-native';

// Si la detección automática falla en tu red, pon aquí la IP LAN de tu PC.
// Ej: '192.168.1.50'. Déjalo en null para autodetectar.
const MANUAL_HOST: string | null = null;

const API_PORT = 4000;

const resolveHost = (): string => {
  if (MANUAL_HOST) {
    return MANUAL_HOST;
  }
  if (Platform.OS === 'web') {
    if (
      typeof window !== 'undefined' &&
      window.location &&
      window.location.hostname
    ) {
      return window.location.hostname;
    }
    return 'localhost';
  }
  // En Expo Go / dev build, el bundle se sirve desde el Metro de la PC.
  // SourceCode.scriptURL -> http://192.168.x.x:8081/index.bundle?...
  const scriptURL = (NativeModules as { SourceCode?: { scriptURL?: string } })
    ?.SourceCode?.scriptURL;
  if (typeof scriptURL === 'string') {
    const match = scriptURL.match(/^https?:\/\/([^/:]+)/);
    if (match) {
      return match[1];
    }
  }
  return 'localhost';
};

export const API_URL = `http://${resolveHost()}:${API_PORT}`;

export interface AuthUser {
  username: string;
  unlockedLevel: number;
  coins: number;
  weapons: number[];
  equippedWeapon: number;
}

export interface EconomyPayload {
  coins: number;
  ownedWeaponIndices: number[];
  equippedWeapon: number;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  token?: string;
}

const request = async <T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> => {
  const { method = 'GET', body, token } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Awaited<ReturnType<typeof fetch>>;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor. Verifica que el backend esté corriendo.',
      0
    );
  }

  const text = await response.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
  }

  if (!response.ok) {
    const message =
      (data as { error?: string }).error ?? 'Error del servidor';
    throw new ApiError(message, response.status);
  }

  return data as T;
};

export const api = {
  register: (username: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: { username, password },
    }),
  login: (username: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { username, password },
    }),
  me: (token: string) => request<{ user: AuthUser }>('/me', { token }),
  unlock: (token: string, level: number) =>
    request<{ user: AuthUser }>('/progress/unlock', {
      method: 'POST',
      body: { level },
      token,
    }),
  saveEconomy: (token: string, economy: EconomyPayload) =>
    request<{ user: AuthUser }>('/progress/save', {
      method: 'POST',
      body: {
        coins: economy.coins,
        ownedWeapons: economy.ownedWeaponIndices,
        equippedWeapon: economy.equippedWeapon,
      },
      token,
    }),
};
