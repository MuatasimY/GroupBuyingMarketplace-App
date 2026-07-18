import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

export default function CreateDealScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isLoadingBiz, setIsLoadingBiz] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [discountedPrice, setDiscountedPrice] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [requiredSquadSize, setRequiredSquadSize] = useState('3');
  const [maxCapacity, setMaxCapacity] = useState('3');
  const [requireApproval, setRequireApproval] = useState(false);

  useEffect(() => {
    async function fetchBusiness() {
      if (!profile?.id) return;
      try {
        const { data, error } = await supabase
          .from('businesses')
          .select('id')
          .eq('owner_id', profile.id)
          .single();
          
        if (error) {
          Alert.alert('Error', 'Please register your business first.');
          router.replace('/(provider)/setup-business');
          return;
        }
        setBusinessId(data.id);
      } catch (err: any) {
        console.error(err);
      } finally {
        setIsLoadingBiz(false);
      }
    }
    fetchBusiness();
  }, [profile?.id]);

  const handleSubmit = async () => {
    if (!businessId) {
      Alert.alert('Error', 'No business found. Please register your business.');
      return;
    }

    // Basic Validation
    if (!originalPrice || !discountedPrice || !startTime || !endTime || !requiredSquadSize) {
      Alert.alert('Validation Error', 'Please fill in all required fields (Prices, Times, Squad Size).');
      return;
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      Alert.alert('Date Error', 'Please enter valid dates and times. (e.g., 2024-05-01T14:00)');
      return;
    }

    setIsSubmitting(true);

    try {
      // NOTE: We only insert fields that strictly match the Phase 1 schema.
      // Title, Category, Max Capacity, and the Approval Toggle are captured here in UI
      // but dropped before insert to avoid Postgres schema mismatch errors.
      
      const { error } = await supabase
        .from('deals')
        .insert({
          business_id: businessId,
          original_price: parseFloat(originalPrice),
          discounted_price: parseFloat(discountedPrice),
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          required_squad_size: parseInt(requiredSquadSize, 10),
          is_active: true,
        });

      if (error) throw error;

      Alert.alert('Success', 'Your Dead Hour deal has been posted successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      Alert.alert('Submission Error', error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingBiz) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#1A1A1A" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Deal</Text>
        <View style={{ width: 60 }} /> {/* Placeholder for balance */}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionText}>Provide details for your Dead Hour slot.</Text>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Deal Title</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Afternoon Haircut Special"
            value={title}
            onChangeText={setTitle}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Category</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Barber, Beauty, Food"
            value={category}
            onChangeText={setCategory}
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.formGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>Original Price ($) *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 50"
              keyboardType="numeric"
              value={originalPrice}
              onChangeText={setOriginalPrice}
              placeholderTextColor="#999"
            />
          </View>
          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={styles.label}>Discounted ($) *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 35"
              keyboardType="numeric"
              value={discountedPrice}
              onChangeText={setDiscountedPrice}
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.formGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>Start Time *</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD HH:MM"
              value={startTime}
              onChangeText={setStartTime}
              placeholderTextColor="#999"
            />
          </View>
          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={styles.label}>End Time *</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD HH:MM"
              value={endTime}
              onChangeText={setEndTime}
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.formGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>Squad Size (Min) *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 3"
              keyboardType="numeric"
              value={requiredSquadSize}
              onChangeText={setRequiredSquadSize}
              placeholderTextColor="#999"
            />
          </View>
          <View style={[styles.formGroup, { flex: 1 }]}>
            <Text style={styles.label}>Max Capacity</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 5"
              keyboardType="numeric"
              value={maxCapacity}
              onChangeText={setMaxCapacity}
              placeholderTextColor="#999"
            />
          </View>
        </View>

        <View style={styles.switchGroup}>
          <View style={{ flex: 1, paddingRight: 20 }}>
            <Text style={styles.switchLabel}>Safety Bouncer</Text>
            <Text style={styles.switchSubtext}>
              Require my manual approval for students joining Public Lobbies for this deal.
            </Text>
          </View>
          <Switch
            value={requireApproval}
            onValueChange={setRequireApproval}
            trackColor={{ false: '#E0E0E0', true: '#1A1A1A' }}
            thumbColor={'#FFF'}
          />
        </View>

        <TouchableOpacity 
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]} 
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>Publish Deal</Text>
          )}
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  centered: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1A1A1A' },
  backButton: { width: 60 },
  backText: { color: '#666', fontSize: 16 },
  scrollContent: { padding: 20, paddingBottom: 60 },
  sectionText: { fontSize: 15, color: '#666', marginBottom: 25 },
  formGroup: { marginBottom: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 14, fontWeight: '600', color: '#1A1A1A', marginBottom: 8 },
  input: {
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
  },
  switchGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    marginBottom: 30,
    marginTop: 10,
  },
  switchLabel: { fontSize: 15, fontWeight: 'bold', color: '#1A1A1A', marginBottom: 4 },
  switchSubtext: { fontSize: 13, color: '#666', lineHeight: 18 },
  submitButton: {
    backgroundColor: '#1A1A1A',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
