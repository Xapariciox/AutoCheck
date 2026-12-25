import { create } from 'zustand';
import type { Session, Tokens, User } from '../api/types';
import { secureStorage } from './secureStorage';

/**
 * SESION (T-09.2). Los tokens van al almacen cifrado; el usuario, solo a memoria.
 * status: 'loading' mientras se mira si habia sesion guardada al abrir la app.
 */
const STORAGE_KEY = 'autocheck.tokens';

/** Junto a los tokens va el usuario, para saber de quien es lo pendiente aun sin conexion. */
type Saved = Tokens & { user?: User | null };
const save = (saved: Saved) =>
  secureStorage.set(STORAGE_KEY, JSON.stringify(saved));

interface SessionState {
  status: 'loading' | 'signedOut' | 'signedIn';
  tokens: Tokens | null;
  user: User | null;
  restore: () => Promise<void>;
  signIn: (session: Session) => Promise<void>;
  setTokens: (tokens: Tokens) => Promise<void>;
  setUser: (user: User) => void;
  signOut: () => Promise<void>;
}

export const useSession = create<SessionState>((set, get) => ({
  status: 'loading',
  tokens: null,
  user: null,

  restore: async () => {
    try {
      const raw = await secureStorage.get(STORAGE_KEY);
      const saved = raw ? (JSON.parse(raw) as Saved) : null;
      if (!saved) return set({ tokens: null, status: 'signedOut' });
      const { user = null, accessToken, refreshToken } = saved;
      set({ user, tokens: { accessToken, refreshToken }, status: 'signedIn' });
    } catch {
      // Almacen ilegible: mejor pedir el login otra vez que dejar la app parada
      set({ tokens: null, status: 'signedOut' });
    }
  },

  signIn: async ({ user, accessToken, refreshToken }) => {
    const tokens = { accessToken, refreshToken };
    await save({ ...tokens, user });
    set({ user, tokens, status: 'signedIn' });
  },

  setTokens: async (tokens) => {
    await save({ ...tokens, user: get().user });
    set({ tokens });
  },

  setUser: (user) => {
    set({ user });
    const { tokens } = get();
    if (tokens) void save({ ...tokens, user });
  },

  signOut: async () => {
    set({ tokens: null, user: null, status: 'signedOut' });
    await secureStorage.remove(STORAGE_KEY);
  },
}));
