import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Modal,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';
import { useAuthStore } from '../../../store/authStore';

const { width } = Dimensions.get('window');

export default function DealDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { profile } = useAuthStore();
  
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lockingIn, setLockingIn] = useState(false);
  
  const [dealData, setDealData] = useState<any>(null);
  const [squadData, setSquadData] = useState<any | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      // 1. Fetch Deal Info
      const { data: dData, error: dError } = await supabase
        .from('deals')
        .select(`*, businesses(*)`)
        .eq('id', id)
        .single();
        
      if (dError) throw dError;
      setDealData(dData);

      // 2. Fetch the target open squad for this deal
      const { data: sData, error: sError } = await supabase
        .from('squads')
        .select(`*, squad_members(user_id)`)
        .eq('deal_id', id)
        .eq('squad_type', 'public')
        .eq('status', 'pending');

      if (sError) throw sError;

      // Filter for the squad that isn't full yet
      if (sData && sData.length > 0) {
         const openSquad = sData.find((s: any) => s.squad_members.length < dData.required_squad_size);
         setSquadData(openSquad || null);
      } else {
         setSquadData(null);
      }

    } catch (err: any) {
      Alert.alert('Error', err.message);
      router.back();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleLockInSpot = async () => {
    try {
      if (!profile) throw new Error("Authentication required.");
      setLockingIn(true);

      let targetSquadId = squadData?.id;

      // Make sure user isn't already in this squad
      if (targetSquadId) {
         const isMember = squadData.squad_members.some((sm: any) => sm.user_id === profile.id);
         if (isMember) {
            Alert.alert("Already Joined", "You are already in this squad.");
            setModalVisible(false);
            return;
         }
      }

      // If no open target squad, create one
      if (!targetSquadId) {
        const { data: newSquad, error: createError } = await supabase
          .from('squads')
          .insert({
            deal_id: id,
            host_id: profile.id,
            squad_type: 'public',
            status: 'pending',
            expires_at: dealData.start_time, // A naive expiration timer
          })
          .select()
          .single();
          
        if (createError) throw createError;
        targetSquadId = newSquad.id;
      }

      // Insert User into squad_members
      const { error: joinError } = await supabase
         .from('squad_members')
         .insert({
            squad_id: targetSquadId,
            user_id: profile.id
         });

      if (joinError) throw joinError;

      Alert.alert('Success!', 'You have successfully locked your spot!');
      setModalVisible(false);
      router.push('/(customer)/my_squads');

    } catch (err: any) {
       Alert.alert('Error', err.message);
    } finally {
       setLockingIn(false);
    }
  };

  if (loading || !dealData) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator size="large" color="#34C759" />
      </View>
    );
  }

  // Formatting variables
  const currentJoinedCount = squadData ? squadData.squad_members.length : 0;
  const reqSize = dealData.required_squad_size || 1;
  const spotsLeft = Math.max(reqSize - currentJoinedCount, 0);

  const startTime = new Date(dealData.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const endTime = new Date(dealData.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroContainer}>
          <Image source={{ uri: dealData.businesses.image_url || 'https://via.placeholder.com/800/' }} style={styles.heroImage} />
          <SafeAreaView style={styles.safeBackArea}>
            <TouchableOpacity 
              style={styles.backButton} 
              onPress={() => router.back()}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
            </TouchableOpacity>
          </SafeAreaView>
        </View>

        <View style={styles.detailsContainer}>
          
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{dealData.businesses.name}</Text>
              <View style={styles.locationReviewRow}>
                <Ionicons name="location" size={16} color="#666" />
                <Text style={styles.locationText}>{dealData.businesses.address || "Location unavailable"}</Text>
                <Text style={styles.ratingText}>
                  ⭐ 4.8 <Text style={styles.reviewCount}>(124)</Text>
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.timeSlotBanner}>
            <Ionicons name="time" size={24} color="#FF9500" />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.timeLabel}>Reserved Dead Hour</Text>
              <Text style={styles.timeValue}>{new Date(dealData.start_time).toLocaleDateString()} @ {startTime} - {endTime}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Squad Status</Text>
            <View style={styles.squadBox}>
              <View style={styles.rosterRow}>
                {Array.from({ length: currentJoinedCount }).map((_, index) => (
                  <View key={`joined-${index}`} style={styles.avatarFilled}>
                    <Ionicons name="person" size={24} color="#FFF" />
                  </View>
                ))}
                {Array.from({ length: spotsLeft }).map((_, index) => (
                  <View key={`empty-${index}`} style={styles.avatarEmpty}>
                    <Ionicons name="person-add" size={24} color="#CCC" />
                  </View>
                ))}
              </View>
              <View style={styles.squadTextContainer}>
                {spotsLeft > 0 ? (
                  <Text style={styles.squadStatusText}>
                    Waiting for <Text style={styles.squadHighlight}>{spotsLeft} more people</Text> to unlock {Math.round((1 - dealData.discounted_price / dealData.original_price) * 100)}% off.
                  </Text>
                ) : (
                  <Text style={[styles.squadStatusText, { color: '#34C759', fontWeight: 'bold' }]}>
                    Squad is complete! The deal is locked in.
                  </Text>
                )}
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What's Included</Text>
            <Text style={styles.descriptionText}>{dealData.businesses.description || "Grab your dead hour discount."}</Text>
            <View style={styles.rulesContainer}>
               <View style={styles.ruleItem}>
                  <Text style={styles.ruleBullet}>•</Text>
                  <Text style={styles.ruleText}>Valid only for the specified time slot.</Text>
                </View>
               <View style={styles.ruleItem}>
                  <Text style={styles.ruleBullet}>•</Text>
                  <Text style={styles.ruleText}>Payment happens at the venue.</Text>
                </View>
            </View>
          </View>

        </View>
      </ScrollView>

      {/* STICKY BOTTOM ACTION BAR */}
      <View style={styles.stickyBottomBar}>
        <View style={styles.priceContainer}>
          <Text style={styles.bottomOriginalPrice}>{dealData.original_price}₺</Text>
          <Text style={styles.bottomDiscountedPrice}>{dealData.discounted_price}₺ <Text style={{ fontSize: 14, color: '#333' }}>/person</Text></Text>
        </View>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.9}
        >
          <Text style={styles.actionButtonText}>Lock in My Spot</Text>
        </TouchableOpacity>
      </View>

      {/* COMMITMENT MODAL (BOTTOM SHEET) */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIndicator} />
            <Text style={styles.modalTitle}>Confirm Reservation</Text>
            
            <View style={styles.warningBox}>
              <Ionicons name="alert-circle" size={28} color="#FF9500" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.warningTitle}>Payment happens in-store</Text>
                <Text style={styles.warningText}>
                  This is a commitment. You will pay {dealData.discounted_price}₺ directly to the business when you arrive.
                </Text>
              </View>
            </View>

            <Text style={styles.commitmentQuestion}>
              Do you commit to showing up at {startTime}?
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
                disabled={lockingIn}
              >
                <Text style={styles.cancelButtonText}>I Need More Time</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.confirmModalButton}
                onPress={handleLockInSpot}
                disabled={lockingIn}
              >
                {lockingIn ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.confirmModalButtonText}>Yes, Lock It In</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120, // Extra padding so scroll doesn't hide behind sticky bar
  },
  heroContainer: {
    width: width,
    height: 350,
    backgroundColor: '#F0F0F0',
    position: 'relative',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    resizeMode: 'cover',
  },
  safeBackArea: {
    position: 'absolute',
    top: 40,
    left: 20,
    zIndex: 10,
  },
  backButton: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  detailsContainer: {
    padding: 20,
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24, // Pull up over the image
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  locationReviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 15,
    color: '#666',
    marginLeft: 4,
    marginRight: 16,
  },
  ratingText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  reviewCount: {
    fontWeight: 'normal',
    color: '#999',
  },
  timeSlotBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFE082',
    marginBottom: 24,
  },
  timeLabel: {
    fontSize: 13,
    color: '#8D6E63',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  timeValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF8F00',
    marginTop: 2,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  squadBox: {
    backgroundColor: '#F9F9F9',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  rosterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 16,
  },
  avatarFilled: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    elevation: 3,
  },
  avatarEmpty: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#CCC',
    borderStyle: 'dashed',
  },
  squadTextContainer: {
    alignItems: 'center',
  },
  squadStatusText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  squadHighlight: {
    color: '#1A1A1A',
    fontWeight: 'bold',
  },
  descriptionText: {
    fontSize: 16,
    color: '#444',
    lineHeight: 24,
    marginBottom: 16,
  },
  rulesContainer: {
    marginTop: 8,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  ruleBullet: {
    fontSize: 18,
    color: '#666',
    marginRight: 10,
    lineHeight: 22,
  },
  ruleText: {
    flex: 1,
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
  },
  mapPlaceholder: {
    height: 180,
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  stickyBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 36, // For safe area on modern phones
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 10,
  },
  priceContainer: {
    justifyContent: 'center',
  },
  bottomOriginalPrice: {
    fontSize: 14,
    color: '#999',
    textDecorationLine: 'line-through',
    fontWeight: '600',
    marginBottom: 2,
  },
  bottomDiscountedPrice: {
    fontSize: 26,
    fontWeight: '900',
    color: '#34C759',
  },
  actionButton: {
    backgroundColor: '#1A1A1A',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    shadowColor: '#34C759',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  actionButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  modalIndicator: {
    width: 40,
    height: 5,
    backgroundColor: '#DDD',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 20,
    textAlign: 'center',
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#FFF3E0',
    padding: 16,
    borderRadius: 16,
    marginBottom: 24,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#E65100',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 14,
    color: '#E65100',
    lineHeight: 20,
  },
  commitmentQuestion: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
  },
  confirmModalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#34C759', // High urgency green
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmModalButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
  },
});
