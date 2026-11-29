import { create } from 'zustand';

export type SessionStatus = 'booting' | 'signedOut' | 'signedIn';

type SessionState = {
  status: SessionStatus;
  accessToken: string | null;
  displayName: string | null;
  setSignedIn: (accessToken: string, displayName: string) => void;
  setAccessToken: (accessToken: string) => void;
  setSignedOut: () => void;
};

// accessToken dan displayName hanya di memori (tidak dipersist): token akses
// berumur pendek dan dibangun ulang lewat refresh token saat aplikasi dibuka
// kembali, bukan disimpan apa adanya.
export const useSession = create<SessionState>((set) => ({
  status: 'booting',
  accessToken: null,
  displayName: null,
  setSignedIn: (accessToken, displayName) => set({ status: 'signedIn', accessToken, displayName }),
  setAccessToken: (accessToken) => set({ accessToken }),
  setSignedOut: () => set({ status: 'signedOut', accessToken: null, displayName: null }),
}));
