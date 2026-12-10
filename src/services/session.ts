import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthUser } from './api';

const TOKEN_KEY = 'muudash.session.token';
const USER_KEY = 'muudash.session.user';

export interface StoredSession extends AuthUser {
  token: string;
}

const normalizeUser = (raw: unknown): AuthUser | null => {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const value = raw as Partial<AuthUser>;
  if (typeof value.username !== 'string') {
    return null;
  }
  return {
    username: value.username,
    unlockedLevel:
      typeof value.unlockedLevel === 'number' ? value.unlockedLevel : 1,
    coins: typeof value.coins === 'number' ? value.coins : 0,
    weapons: Array.isArray(value.weapons)
      ? value.weapons.filter((n) => typeof n === 'number')
      : [0],
    equippedWeapon:
      typeof value.equippedWeapon === 'number' ? value.equippedWeapon : 0,
  };
};

export const saveSession = async (
  token: string,
  user: AuthUser
): Promise<void> => {
  await AsyncStorage.multiSet([
    [TOKEN_KEY, token],
    [USER_KEY, JSON.stringify(user)],
  ]);
};

export const loadSession = async (): Promise<StoredSession | null> => {
  const entries = await AsyncStorage.multiGet([TOKEN_KEY, USER_KEY]);
  const token = entries[0]?.[1] ?? null;
  const userRaw = entries[1]?.[1] ?? null;
  if (!token || !userRaw) {
    return null;
  }
  try {
    const user = normalizeUser(JSON.parse(userRaw));
    if (!user) {
      return null;
    }
    return { token, ...user };
  } catch {
    return null;
  }
};

export const clearSession = async (): Promise<void> => {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
};
