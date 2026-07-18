import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';

export default function DealCard({ deal }: { deal: any }) {
  const router = useRouter();

  // Pulsing animation for the timer
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const venueName = deal.businesses?.name || 'Venue Name';
  const category = deal.businesses?.category || 'Category';
  const coverImage = deal.businesses?.image_url || 'https://via.placeholder.com/800x400?text=Venue+Image';
  const requiredSize = deal.required_squad_size || 1;
  const originalPrice = deal.original_price;
  const discountedPrice = deal.discounted_price;
  
  // Try to parse out the time slot
  const startTime = new Date(deal.start_time);
  const endTime = new Date(deal.end_time);
  const timeSlot = `${startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  // Default gamification UI (for feed)
  const currentJoined = deal.current_joined || 0; // If derived from query
  const fillPercentage = Math.min((currentJoined / requiredSize) * 100, 100);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={styles.cardContainer}
      onPress={() => router.push(`/(customer)/deal/${deal.id}`)}
    >
      <View style={styles.imageContainer}>
        <Image style={styles.image} source={{ uri: coverImage }} />
        
        <View style={styles.overlayContainer}>
          <Animated.View style={[styles.timePill, styles.pulsePill, { transform: [{ scale: pulseAnim }] }]}>
            <Text style={styles.pulseText}>⏳ Starts {startTime.toLocaleDateString()}</Text>
          </Animated.View>

          <View style={[styles.timePill, styles.slotPill]}>
            <Text style={styles.slotText}>{timeSlot}</Text>
          </View>
        </View>
      </View>

      <View style={styles.detailsContainer}>
        <View style={styles.titleRow}>
          <Text style={styles.venueName} numberOfLines={1}>
            {venueName}
          </Text>
          <Text style={styles.category}>{category}</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.discountedPrice}>{discountedPrice}₺</Text>
          <Text style={styles.originalPrice}>~~{originalPrice}₺~~</Text>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressText}>
              {currentJoined}/{requiredSize} Joined
            </Text>
            {requiredSize - currentJoined > 0 ? (
              <Text style={styles.spotsLeftText}>
                {requiredSize - currentJoined} {requiredSize - currentJoined === 1 ? 'Spot' : 'Spots'} Left!
              </Text>
            ) : (
              <Text style={styles.spotsLeftText} style={{ color: '#34C759' }}>Squad Full!</Text>
            )}
          </View>
          <View style={styles.progressBarBackground}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${fillPercentage}%` },
              ]}
            />
          </View>
        </View>

        <View style={styles.actionButton}>
          <Text style={styles.actionButtonText}>
            View Deal
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    overflow: 'hidden',
  },
  imageContainer: {
    height: 200,
    width: '100%',
    position: 'relative',
    backgroundColor: '#EDEDED',
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    resizeMode: 'cover',
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    padding: 12,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  pulsePill: {
    backgroundColor: '#FF3B30',
    shadowColor: '#FF3B30',
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  pulseText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  slotPill: {
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  slotText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
  detailsContainer: {
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  venueName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    flex: 1,
    marginRight: 10,
  },
  category: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  discountedPrice: {
    fontSize: 24,
    fontWeight: '900',
    color: '#34C759',
    marginRight: 8,
  },
  originalPrice: {
    fontSize: 16,
    color: '#A1A1A1',
    fontWeight: '500',
    textDecorationLine: 'line-through',
  },
  progressSection: {
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  spotsLeftText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF9500',
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#E5E5E5',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#34C759',
    borderRadius: 4,
  },
  actionButton: {
    backgroundColor: '#1A1A1A',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});
