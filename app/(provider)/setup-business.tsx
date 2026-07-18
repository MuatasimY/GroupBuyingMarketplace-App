import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView, SafeAreaView } from 'react-native';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';

export default function SetupBusinessScreen() {
  const { profile } = useAuthStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [address, setAddress] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleCreateBusiness() {
    if (!name || !category || !address) {
      Alert.alert('Error', 'Please fill in the required fields (Name, Category, Address)');
      return;
    }

    if (!profile?.id) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('businesses').insert({
        owner_id: profile.id,
        name,
        description,
        category,
        address,
        image_url: imageUrl || 'https://via.placeholder.com/400x200?text=Business+Image',
      });

      if (error) throw error;
      
      Alert.alert('Success', 'Business registered successfully!');
      router.replace('/(provider)/dashboard');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Register Your Business</Text>
        <Text style={styles.subtitle}>Tell students what you offer to start posting Dead Hour deals.</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Business Name *</Text>
          <TextInput style={styles.input} placeholder="e.g. Barber Pro" value={name} onChangeText={setName} />

          <Text style={styles.label}>Business Category *</Text>
          <TextInput style={styles.input} placeholder="e.g. Barber / Coffee / Spa" value={category} onChangeText={setCategory} />

          <Text style={styles.label}>Address *</Text>
          <TextInput style={styles.input} placeholder="123 Student St, Campus City" value={address} onChangeText={setAddress} />

          <Text style={styles.label}>Description</Text>
          <TextInput 
            style={[styles.input, styles.textArea]} 
            placeholder="Tell students about your business..." 
            multiline 
            numberOfLines={4}
            value={description} 
            onChangeText={setDescription} 
          />

          <Text style={styles.label}>Business Image URL</Text>
          <TextInput 
            style={styles.input} 
            placeholder="https://example.com/logo.jpg" 
            value={imageUrl} 
            onChangeText={setImageUrl} 
          />
        </View>

        <TouchableOpacity 
          style={[styles.primaryButton, loading && styles.disabled]} 
          onPress={handleCreateBusiness}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Register Business</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  scroll: { padding: 30 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1A1A1A', marginBottom: 10 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30 },
  form: { gap: 20, marginBottom: 30 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  input: { backgroundColor: '#F9F9F9', borderRadius: 12, padding: 15, fontSize: 16, borderWidth: 1, borderColor: '#EEE' },
  textArea: { height: 100, textAlignVertical: 'top' },
  primaryButton: { backgroundColor: '#2E7D32', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  disabled: { opacity: 0.7 },
  backBtn: { padding: 20, alignItems: 'center' },
  backText: { color: '#666' }
});
