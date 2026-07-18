import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

export function useRealtimeDeal(dealId: string | undefined) {
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!dealId) return;

        // Subscribe to inserts on the deal_participants table for this specific deal
        const channel = supabase
            .channel(`realtime-deal-${dealId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'deal_participants',
                    filter: `deal_id=eq.${dealId}`
                },
                (payload) => {
                    console.log('New participant joined!', payload);
                    // This forces Tanstack Query to refetch the 'deal' query, automatically updating the progress bar and participant list on the UI
                    queryClient.invalidateQueries({ queryKey: ['deal', dealId] });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [dealId, queryClient]);
}
