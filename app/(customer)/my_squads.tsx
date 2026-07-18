import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

export default function MySquadsScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'pending' | 'ready'>('pending');
  const [squads, setSquads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMySquads = async () => {
    try {
      setLoading(true);
      if (!profile) throw new Error("Authentication missing");

      // We select squad_members, expanding squad -> deal -> business
      const { data, error } = await supabase
        .from('squad_members')
        .select(`
          id,
          squads (
            *,
            deals (
              *,
              businesses (*)
            ),
            squad_members (id)
          )
        `)
        .eq('user_id', profile.id);

      if (error) throw error;
      setSquads(data || []);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMySquads();
  }, [profile]);

  const handleShare = () => {
    Alert.alert('Share', 'Opening WhatsApp share sheet...');
  };

  const mySquadItems = squads.map(sm => sm.squads).filter(s => s !== null);

  const pendingSquads = mySquadItems.filter(s => s.status === 'pending');
  const readySquads = mySquadItems.filter(s => s.status === 'unlocked');

  const renderPendingSquads = () => {
    if (pendingSquads.length === 0 && !loading) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No pending squads right now.</Text>
        </View>
      );
    }

    return pendingSquads.map((squad) => {
      const deal = squad.deals;
      const business = deal?.businesses;
      
      const requiredSize = deal?.required_squad_size || 1;
      const currentJoined = squad.squad_members?.length || 0;
      const spotsLeft = Math.max(requiredSize - currentJoined, 0);

      const startTime = new Date(deal?.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const endTime = new Date(deal?.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      return (
        <View key={squad.id} style={styles.pendingCard}>
          <View style={styles.pendingHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dealName}>{business?.name || 'Deal Name'}</Text>
              <Text style={styles.timeSlot}>{startTime} - {endTime}</Text>
            </View>
            <View style={styles.timerBadge}>
              <Ionicons name="time" size={16} color="#D32F2F" />
              <Text style={styles.timerText}>Ticking</Text>
            </View>
          </View>

          <Text style={styles.rosterText}>
            Squad Status: {currentJoined}/{requiredSize} Joined
          </Text>

          <View style={styles.rosterRow}>
            {Array.from({ length: currentJoined }).map((_, idx) => (
              <View key={`filled-${idx}`} style={styles.avatarFilled}>
                <Ionicons name="person" size={24} color="#FFF" />
              </View>
            ))}
            {Array.from({ length: spotsLeft }).map((_, idx) => (
              <View key={`empty-${idx}`} style={styles.avatarEmpty}>
                <Ionicons name="person-add" size={24} color="#CCC" />
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <Ionicons name="logo-whatsapp" size={20} color="#FFF" style={{ marginRight: 8 }} />
            <Text style={styles.shareButtonText}>Share to WhatsApp to Fill!</Text>
          </TouchableOpacity>
        </View>
      );
    });
  };

  const renderReadyTickets = () => {
    if (readySquads.length === 0 && !loading) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>You don't have any ready tickets yet.</Text>
        </View>
      );
    }

    return readySquads.map((squad) => {
      const deal = squad.deals;
      const business = deal?.businesses;
      const startTime = new Date(deal?.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const endTime = new Date(deal?.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      return (
        <View key={squad.id} style={styles.ticketCard}>
          <View style={styles.ticketHeader}>
            <View style={styles.successBadge}>
              <Ionicons name="checkmark-circle" size={18} color="#FFF" />
              <Text style={styles.successText}>SQUAD COMPLETE</Text>
            </View>
          </View>

          <View style={styles.ticketBody}>
            <Text style={styles.ticketDealName}>{business?.name}</Text>
            <Text style={styles.ticketTimeSlot}>{new Date(deal?.start_time).toLocaleDateString()} @ {startTime} - {endTime}</Text>
            
            <View style={styles.addressRow}>
              <Ionicons name="location" size={18} color="#666" />
              <Text style={styles.addressText}>{business?.address || "Address Unavailable"}</Text>
            </View>
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.cutoutLeft} />
            <View style={styles.dashedLine} />
            <View style={styles.cutoutRight} />
          </View>

          <View style={styles.qrContainer}>
            <Image source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg' }} style={styles.qrImage} />
            <Text style={styles.ticketCode}>{squad.id.substring(0,8).toUpperCase()}</Text>
            <Text style={styles.instructionText}>
              Show this to the counter to pay your {deal?.discounted_price}₺ discounted rate.
            </Text>
          </View>
        </View>
      );
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Dashboard</Text>
      </View>

      <View style={styles.toggleWrapper}>
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[styles.toggleButton, activeTab === 'pending' && styles.toggleButtonActive]}
            onPress={() => setActiveTab('pending')}
            activeOpacity={0.8}
          >
            <Text style={[styles.toggleButtonText, activeTab === 'pending' && styles.toggleButtonTextActive]}>
              ⏳ Pending Squads
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleButton, activeTab === 'ready' && styles.toggleButtonActive]}
            onPress={() => setActiveTab('ready')}
            activeOpacity={0.8}
          >
            <Text style={[styles.toggleButtonText, activeTab === 'ready' && styles.toggleButtonTextActive]}>
              🎟️ Ready Tickets
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={
           <RefreshControl refreshing={loading} onRefresh={fetchMySquads} tintColor="#34C759" />
        }
      >
        {activeTab === 'pending' ? renderPendingSquads() : renderReadyTickets()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10, backgroundColor: '#FFF' },
  title: { fontSize: 28, fontWeight: '900', color: '#1A1A1A' },
  toggleWrapper: { backgroundColor: '#FFF', paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  toggleContainer: { flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 12, padding: 4 },
  toggleButton: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  toggleButtonActive: { backgroundColor: '#FFF', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  toggleButtonText: { fontSize: 15, fontWeight: 'bold', color: '#6B7280' },
  toggleButtonTextActive: { color: '#1A1A1A' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  emptyContainer: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, color: '#888', fontStyle: 'italic' },
  pendingCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#FFEFE5', shadowColor: '#FF6B00', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  pendingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  dealName: { fontSize: 20, fontWeight: 'bold', color: '#1A1A1A', marginBottom: 4 },
  timeSlot: { fontSize: 14, color: '#666', fontWeight: '500' },
  timerBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFEBEB', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#FFCDCD' },
  timerText: { color: '#D32F2F', fontWeight: '900', fontSize: 14, marginLeft: 4 },
  rosterText: { fontSize: 14, fontWeight: 'bold', color: '#1A1A1A', marginBottom: 12 },
  rosterRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  avatarFilled: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center' },
  avatarEmpty: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#F9F9F9', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#DDD', borderStyle: 'dashed' },
  shareButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#25D366', paddingVertical: 14, borderRadius: 12 },
  shareButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  ticketCard: { backgroundColor: '#FFF', borderRadius: 20, marginBottom: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 15, elevation: 8 },
  ticketHeader: { backgroundColor: '#34C759', paddingVertical: 12, alignItems: 'center' },
  successBadge: { flexDirection: 'row', alignItems: 'center' },
  successText: { color: '#FFF', fontWeight: '900', fontSize: 13, letterSpacing: 2, marginLeft: 6 },
  ticketBody: { padding: 24, backgroundColor: '#FFF' },
  ticketDealName: { fontSize: 24, fontWeight: '900', color: '#1A1A1A', marginBottom: 4 },
  ticketTimeSlot: { fontSize: 16, fontWeight: 'bold', color: '#FF9500', marginBottom: 16 },
  addressRow: { flexDirection: 'row', alignItems: 'center' },
  addressText: { fontSize: 14, color: '#666', marginLeft: 6, flex: 1 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', height: 30, backgroundColor: '#FFF', overflow: 'hidden', marginBottom: -15, zIndex: 10 },
  cutoutLeft: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#F8F9FA', marginLeft: -15 },
  dashedLine: { flex: 1, height: 1, borderWidth: 1.5, borderColor: '#E0E0E0', borderStyle: 'dashed', marginHorizontal: 10 },
  cutoutRight: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#F8F9FA', marginRight: -15 },
  qrContainer: { backgroundColor: '#FAFAFA', padding: 30, alignItems: 'center' },
  qrImage: { width: 150, height: 150, marginBottom: 16 },
  ticketCode: { fontSize: 22, fontWeight: '900', color: '#1A1A1A', letterSpacing: 3, marginBottom: 12 },
  instructionText: { fontSize: 14, color: '#666', textAlign: 'center', fontWeight: '500', paddingHorizontal: 20 },
});
