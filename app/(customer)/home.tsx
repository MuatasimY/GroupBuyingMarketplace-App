import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DealCard from '../../components/DealCard';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

export default function CustomerHome() {
  const { profile, signOut } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDeals = async () => {
    setLoading(true);
    try {
      // Phase 6 Data Binding: Fetch from deals joined with businesses
      // Condition: is_active = true and start_time > now()
      const { data, error } = await supabase
        .from('deals')
        .select(`
          *,
          businesses (*)
        `)
        .eq('is_active', true)
        .gte('end_time', new Date().toISOString())
        .order('start_time', { ascending: true });

      if (error) throw error;
      setDeals(data || []);
    } catch (err: any) {
      Alert.alert('Error loading deals', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeals();
  }, []);

  // Soft Filtering on client side
  const filteredDeals = deals.filter((deal) => {
    const venue = deal.businesses?.name || '';
    return venue.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* TOP HEADER: Search Bar */}
      <View style={styles.headerContainer}>
        <View style={styles.greetingRow}>
          <View>
             <Text style={styles.greeting}>Hey, {profile?.full_name || 'Student'}!</Text>
             <Text style={styles.title}>Explore Dead Hours</Text>
          </View>
          <TouchableOpacity style={styles.profileCircle} onPress={signOut}>
            <Text style={styles.logoutIcon}>🚪</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search venues, deals..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>



      {/* THE FEED */}
      <FlatList
        data={filteredDeals}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.feedContainer}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <DealCard deal={item} />}
        refreshControl={
           <RefreshControl refreshing={loading} onRefresh={fetchDeals} tintColor="#34C759" />
        }
        ListEmptyComponent={
          !loading ? (
             <View style={styles.emptyContainer}>
               <Text style={styles.emptyIcon}>📍</Text>
               <Text style={styles.emptyTitle}>No deals found</Text>
               <Text style={styles.emptySubtitle}>Try adjusting your search or filters.</Text>
             </View>
          ) : (
            <ActivityIndicator size="large" color="#34C759" style={{ marginTop: 40 }} />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: '#FFF',
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  greeting: { fontSize: 16, color: '#666' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1A1A1A' },
  profileCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutIcon: { fontSize: 20 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1A1A1A',
  },

  feedContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
});
