import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Business, Deal, Squad } from '../../types/database';

export default function ProviderDashboard() {
  const { profile, signOut } = useAuthStore();
  const router = useRouter();
  
  const [business, setBusiness] = useState<Business | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [squads, setSquads] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    if (!profile?.id) return;
    setIsLoading(true);
    try {
      // 1. Fetch Business info
      const { data: bizData, error: bizError } = await supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', profile.id)
        .single();

      if (bizError && bizError.code !== 'PGRST116') throw bizError;
      setBusiness(bizData as Business);

      if (bizData) {
        // 2. Fetch Active/Recent Deals
        const { data: dealsData, error: dealsError } = await supabase
          .from('deals')
          .select('*')
          .eq('business_id', bizData.id)
          .order('start_time', { ascending: true });

        if (dealsError) throw dealsError;
        setDeals(dealsData as Deal[]);

        // 3. Fetch Squads successfully booked for this business (unlocked)
        const { data: squadsData, error: squadsError } = await supabase
          .from('squads')
          .select(`
            *,
            deals!inner (
              business_id,
              start_time,
              end_time,
              discounted_price,
              required_squad_size
            )
          `)
          .eq('deals.business_id', bizData.id)
          .eq('status', 'unlocked')
          .order('created_at', { ascending: false });

        if (squadsError) throw squadsError;
        setSquads(squadsData || []);
      }
    } catch (error: any) {
      Alert.alert('Dashboard Error', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [profile?.id]);

  if (!business && !isLoading) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Welcome to Provider Hub</Text>
        <Text style={styles.subtitle}>Register your business to start posting Deals.</Text>
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => router.push('/(provider)/setup-business')}
        >
          <Text style={styles.buttonText}>Register Business</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={signOut} style={{ marginTop: 20 }}>
          <Text style={{ color: '#666' }}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // We have multiple lists, so we use a structural approach
  const renderContent = () => {
    if (isLoading && !business) {
      return <ActivityIndicator size="large" color="#000" style={{ marginTop: 50 }} />;
    }

    return (
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionHeader}>Active Deals ({deals.length})</Text>
        {deals.length === 0 ? (
          <Text style={styles.emptyText}>No deals posted. Tap + to create one.</Text>
        ) : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={deals}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.horizontalList}
            renderItem={({ item }) => (
              <View style={[styles.card, styles.dealCard]}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Dead Hour</Text>
                  <View style={[styles.badge, { backgroundColor: item.is_active ? '#E8F5E9' : '#F5F5F5' }]}>
                    <Text style={[styles.badgeText, { color: item.is_active ? '#2E7D32' : '#999' }]}>
                      {item.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.timeText}>
                  {new Date(item.start_time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </Text>
                <Text style={styles.priceText}>
                  ${Number(item.discounted_price).toFixed(2)} 
                  <Text style={styles.strikethrough}> ${Number(item.original_price).toFixed(2)}</Text>
                </Text>
                <Text style={styles.squadText}>Squad Size: {item.required_squad_size}</Text>
              </View>
            )}
          />
        )}

        <Text style={styles.sectionHeader}>Upcoming Booked Squads ({squads.length})</Text>
        {squads.length === 0 ? (
          <Text style={styles.emptyText}>No confirmed squads yet.</Text>
        ) : (
          <FlatList
            data={squads}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.verticalList}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <View style={[styles.card, styles.squadCard]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.cardTitle}>Confirmed Squad</Text>
                  <View style={[styles.badge, { backgroundColor: '#E3F2FD' }]}>
                    <Text style={[styles.badgeText, { color: '#1565C0' }]}>{item.squad_type.toUpperCase()}</Text>
                  </View>
                </View>
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.timeText}>
                    Starts: {new Date(item.deals?.start_time).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  <Text style={styles.squadText}>Size: {item.deals?.required_squad_size} Students</Text>
                </View>
              </View>
            )}
          />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.bizName}>{business?.name || 'Provider Hub'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={[{ key: 'content' }]}
        renderItem={renderContent}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={fetchData} tintColor="#000" />}
        contentContainerStyle={{ paddingBottom: 100 }}
      />

      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => router.push('/(provider)/create_deal')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  center: { justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: { padding: 20, backgroundColor: '#FFF', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#1A1A1A' },
  bizName: { fontSize: 16, color: '#666', marginTop: 2, fontWeight: '600' },
  logoutBtn: { backgroundColor: '#F5F5F5', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  logoutText: { color: '#666', fontWeight: 'bold' },
  primaryButton: { backgroundColor: '#1A1A1A', padding: 15, borderRadius: 10, marginTop: 20 },
  buttonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  sectionHeader: { fontSize: 18, fontWeight: 'bold', color: '#1A1A1A', paddingHorizontal: 20, marginTop: 20, marginBottom: 10 },
  emptyText: { paddingHorizontal: 20, color: '#999', fontStyle: 'italic', marginBottom: 20 },
  horizontalList: { paddingHorizontal: 15, paddingBottom: 10 },
  verticalList: { paddingHorizontal: 20, paddingBottom: 20 },
  card: { backgroundColor: '#FFF', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, marginBottom: 15 },
  dealCard: { width: 280, marginHorizontal: 5, borderLeftWidth: 4, borderLeftColor: '#1A1A1A' },
  squadCard: { borderLeftWidth: 4, borderLeftColor: '#1565C0' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontWeight: 'bold', fontSize: 16, color: '#333' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: 'bold' },
  timeText: { fontSize: 14, color: '#555', marginBottom: 6 },
  priceText: { fontSize: 18, fontWeight: 'bold', color: '#1A1A1A', marginBottom: 4 },
  strikethrough: { fontSize: 14, color: '#999', textDecorationLine: 'line-through', fontWeight: 'normal' },
  squadText: { fontSize: 13, color: '#666' },
  fab: { position: 'absolute', bottom: 30, right: 30, width: 64, height: 64, borderRadius: 32, backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  fabText: { color: '#FFF', fontSize: 32, fontWeight: '300', marginBottom: 2 },
  subtitle: { fontSize: 16, color: '#666', marginTop: 10, textAlign: 'center' }
});
