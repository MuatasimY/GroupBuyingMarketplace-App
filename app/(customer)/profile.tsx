import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { useRouter } from 'expo-router';

export default function CustomerProfileScreen() {
  const { profile, signOut } = useAuthStore();
  const router = useRouter();
  const [email, setEmail] = useState('');

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to permanently delete your account? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: () => {
            // Delete account logic would go here
            console.log('Account deletion requested');
            Alert.alert("Account Deleted", "Your account has been successfully deleted. (Simulation)");
            handleSignOut();
          }
        }
      ]
    );
  };

  const handleOpenPrivacyPolicy = () => {
    Linking.openURL('https://example.com/privacy-policy');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* User Info & Gamification */}
        <View style={styles.headerSection}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'U'}
            </Text>
          </View>
          <Text style={styles.userName}>{profile?.full_name || 'Student'}</Text>
          
          <View style={styles.gamificationCard}>
            <Ionicons name="wallet" size={24} color="#4CAF50" style={styles.gamificationIcon} />
            <View>
              <Text style={styles.gamificationTitle}>Total Saved</Text>
              <Text style={styles.gamificationAmount}>₺0 Saved this semester</Text>
            </View>
          </View>
        </View>

        {/* Trust & Verification */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trust & Verification</Text>
          <View style={styles.card}>
            <View style={styles.verifyHeaderRow}>
              <Ionicons name="school" size={20} color="#1565C0" />
              <Text style={styles.verifyTitle}>Verify University Email</Text>
              <View style={styles.badge}>
                 <Text style={styles.badgeText}>Unverified</Text>
              </View>
            </View>
            <Text style={styles.verifyDescription}>
              Verify your student status to unlock exclusive university deals.
            </Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="student@gelisim.edu.tr"
                placeholderTextColor="#9e9e9e"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TouchableOpacity style={styles.verifyButton}>
                <Text style={styles.verifyButtonText}>Verify</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Settings & Links */}
        <View style={styles.section}>
             <Text style={styles.sectionTitle}>About</Text>
             <TouchableOpacity style={styles.linkRow} onPress={handleOpenPrivacyPolicy}>
               <Ionicons name="document-text-outline" size={20} color="#333" />
               <Text style={styles.linkText}>Privacy Policy</Text>
               <Ionicons name="chevron-forward" size={20} color="#ccc" style={styles.chevron} />
             </TouchableOpacity>
             
             <TouchableOpacity style={styles.linkRow} onPress={() => { handleSignOut(); setTimeout(() => router.push('/(auth)/provider-auth'), 100); }}>
               <Ionicons name="business-outline" size={20} color="#333" />
               <Text style={styles.linkText}>Business Owner Login</Text>
               <Ionicons name="chevron-forward" size={20} color="#ccc" style={styles.chevron} />
             </TouchableOpacity>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
           <Text style={styles.sectionTitle}>Account</Text>
           <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
             <Ionicons name="log-out-outline" size={20} color="#333" />
             <Text style={styles.logoutText}>Sign Out</Text>
           </TouchableOpacity>
           
           <TouchableOpacity style={styles.deleteButton} onPress={handleDeleteAccount}>
             <Ionicons name="warning-outline" size={20} color="#d32f2f" />
             <Text style={styles.deleteText}>Delete Account</Text>
           </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 10,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1565C0',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  gamificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    padding: 16,
    borderRadius: 16,
    width: '100%',
  },
  gamificationIcon: {
    marginRight: 12,
  },
  gamificationTitle: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '600',
    marginBottom: 4,
  },
  gamificationAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1B5E20',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  verifyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  verifyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
    flex: 1,
  },
  badge: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E65100',
  },
  verifyDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginRight: 8,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#FAFAFA',
  },
  verifyButton: {
    backgroundColor: '#1565C0',
    height: 48,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  verifyButtonText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  linkText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  chevron: {
    opacity: 0.5,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  logoutText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
    fontWeight: '500',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    padding: 16,
    borderRadius: 12,
  },
  deleteText: {
    fontSize: 16,
    color: '#d32f2f',
    marginLeft: 12,
    fontWeight: 'bold',
  },
});
