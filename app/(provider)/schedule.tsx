import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

interface ScheduleItem {
  id: string; // The slot id
  serviceName: string;
  customerName: string;
  discountPrice: number;
  startTime: Date;
  endTime: Date;
}

export default function ProviderSchedule() {
  const { profile } = useAuthStore();
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSchedule = async () => {
    if (!profile?.id) return;
    setIsLoading(true);

    // Query booking slots that are 'booked' belonging to this provider
    // and join the services and appointments (to get the customer profile)
    const { data, error } = await supabase
      .from('booking_slots')
      .select(`
        id,
        start_time,
        end_time,
        discount_price,
        services ( title ),
        appointments (
          profiles ( full_name )
        )
      `)
      .eq('provider_id', profile.id)
      .eq('status', 'booked')
      .order('start_time', { ascending: true });

    if (error) {
      Alert.alert('Error', error.message);
    } else if (data) {
      const parsedData: ScheduleItem[] = data.map((item: any) => {
        const serviceTitle = Array.isArray(item.services) ? item.services[0]?.title : item.services?.title;

        // Appointments might be an array depending on how Supabase structures the 1-to-many relationship mapping
        const appointmentObj = Array.isArray(item.appointments) ? item.appointments[0] : item.appointments;
        const customerName = appointmentObj && Array.isArray(appointmentObj.profiles)
          ? appointmentObj.profiles[0]?.full_name
          : appointmentObj?.profiles?.full_name;

        return {
          id: item.id,
          serviceName: serviceTitle || 'Unknown Service',
          customerName: customerName || 'Unknown Customer',
          discountPrice: item.discount_price,
          startTime: new Date(item.start_time),
          endTime: new Date(item.end_time),
        };
      });

      setSchedule(parsedData);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchSchedule();
  }, [profile?.id]);

  const renderItem = ({ item }: { item: ScheduleItem }) => {
    const dateStr = item.startTime.toLocaleDateString();
    const startTimeStr = item.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const endTimeStr = item.endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.dateText}>{dateStr}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Booked</Text>
          </View>
        </View>

        <Text style={styles.serviceName}>{item.serviceName}</Text>
        <Text style={styles.customerName}>For: {item.customerName}</Text>

        <View style={styles.detailsRow}>
          <View style={styles.timeContainer}>
            <Text style={styles.timeLabel}>Time</Text>
            <Text style={styles.timeText}>
              {startTimeStr} - {endTimeStr}
            </Text>
          </View>

          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>Collect in store</Text>
            <Text style={styles.discountPrice}>${item.discountPrice.toFixed(2)}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>My Schedule</Text>
        </View>

        {isLoading && schedule.length === 0 ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#007AFF" />
          </View>
        ) : (
          <FlatList
            data={schedule}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            onRefresh={fetchSchedule}
            refreshing={isLoading}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No appointments booked yet.</Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  headerRow: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#2E7D32', // Green accent to signify confirmed revenue
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  badge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: 'bold',
  },
  serviceName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 16,
    color: '#007AFF', // Emphasize customer's name
    marginBottom: 16,
    fontWeight: '500',
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  timeContainer: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    fontSize: 11,
    color: '#D32F2F', // Alert provider they need to collect money
    fontWeight: '600',
    marginBottom: 4,
  },
  discountPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  emptyContainer: {
    paddingTop: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});
