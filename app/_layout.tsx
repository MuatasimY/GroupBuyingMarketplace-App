import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';

const queryClient = new QueryClient();

export default function RootLayout() {
  const { session, profile, initialized, setSession, initialize } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  // 1. Initialize Auth on Mount
  useEffect(() => {
    initialize();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 2. Navigation Firewall (The Traffic Cop)
  useEffect(() => {
    if (!initialized) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inCustomerGroup = segments[0] === '(customer)';
    const inProviderGroup = segments[0] === '(provider)';
    const inOnboardingGroup = segments[0] === '(onboarding)';

    // If user hasn't seen onboarding, force them there
    if (!useAuthStore.getState().hasSeenOnboarding && !session) {
      if (!inOnboardingGroup) {
        router.replace('/(onboarding)/welcome');
      }
      return;
    }

    if (!session) {
      // User is not logged in, but has seen onboarding
      if (!inAuthGroup) {
        router.replace('/(auth)/login');
      }
    } else if (profile) {
      // User IS logged in and profile is loaded
      const role = profile.role;

      if (inAuthGroup || inOnboardingGroup) {
        // Logged in user trying to access auth/onboarding screens -> direct to their dashboard
        if (role === 'provider') {
          router.replace('/(provider)/dashboard');
        } else {
          router.replace('/(customer)/home');
        }
      } else if (role === 'provider' && !inProviderGroup) {
        // Provider trying to access customer side
        router.replace('/(provider)/dashboard');
      } else if (role === 'student' && !inCustomerGroup) {
        // Student trying to access provider side
        router.replace('/(customer)/home');
      }
    }
  }, [session, profile, initialized, segments]);

  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(customer)" />
        <Stack.Screen name="(provider)" />
      </Stack>
    </QueryClientProvider>
  );
}
