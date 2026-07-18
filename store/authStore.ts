import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Profile } from '../types/database';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  initialized: boolean;
  hasSeenOnboarding: boolean;
  
  // Actions
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  fetchProfile: (uid: string) => Promise<void>;
  initialize: () => Promise<void>;
  signOut: () => Promise<void>;
  setHasSeenOnboarding: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  profile: null,
  initialized: false,
  hasSeenOnboarding: false,

  setSession: (session) => {
    set({ session, user: session?.user || null });
    if (session?.user) {
      get().fetchProfile(session.user.id);
    } else {
      set({ profile: null });
    }
  },

  setProfile: (profile) => set({ profile }),
  
  setHasSeenOnboarding: (value) => set({ hasSeenOnboarding: value }),

  fetchProfile: async (uid: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .single();

      if (error) throw error;
      set({ profile: data });
    } catch (error) {
      console.error('Error fetching profile:', error);
      set({ profile: null });
    }
  },

  initialize: async () => {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const seenOnboarding = await AsyncStorage.getItem('hasSeenOnboarding');
    
    const { data: { session } } = await supabase.auth.getSession();
    
    set({ 
        session, 
        user: session?.user || null, 
        hasSeenOnboarding: seenOnboarding === 'true',
        initialized: true 
    });
    
    if (session?.user) {
      await get().fetchProfile(session.user.id);
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null, profile: null });
  },
}));
