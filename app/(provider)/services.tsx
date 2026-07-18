import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Modal,
    TextInput,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

export interface Service {
    id: string;
    provider_id: string;
    title: string;
    description: string;
    standard_price: number;
    duration_minutes: number;
}

export default function ProviderServices() {
    const { profile } = useAuthStore();
    const [services, setServices] = useState<Service[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);

    // Form State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [standardPrice, setStandardPrice] = useState('');
    const [durationMinutes, setDurationMinutes] = useState('');

    const fetchServices = async () => {
        if (!profile?.id) return;

        setIsLoading(true);
        const { data, error } = await supabase
            .from('services')
            .select('*')
            .eq('provider_id', profile.id)
            .order('created_at', { ascending: false });

        if (error) {
            Alert.alert('Error fetching services', error.message);
        } else if (data) {
            setServices(data as Service[]);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchServices();
    }, [profile?.id]);

    const handleAddService = async () => {
        if (!title || !standardPrice || !durationMinutes) {
            Alert.alert('Error', 'Please fill out Title, Price, and Duration.');
            return;
        }

        if (!profile?.id) {
            Alert.alert('Error', 'Authentication error. Please log in again.');
            return;
        }

        setIsLoading(true);
        const { error } = await supabase
            .from('services')
            .insert({
                provider_id: profile.id,
                title,
                description,
                standard_price: parseFloat(standardPrice),
                duration_minutes: parseInt(durationMinutes, 10),
            });

        if (error) {
            Alert.alert('Error Adding Service', error.message);
            setIsLoading(false);
        } else {
            setModalVisible(false);

            // Reset form inputs
            setTitle('');
            setDescription('');
            setStandardPrice('');
            setDurationMinutes('');

            Alert.alert('Success', 'Service successfully added!');
            await fetchServices();
        }
    };

    const renderItem = ({ item }: { item: Service }) => {
        return (
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <Text style={styles.titleText}>{item.title}</Text>
                    <Text style={styles.priceText}>${item.standard_price.toFixed(2)}</Text>
                </View>

                <Text style={styles.descriptionText}>
                    {item.description || "No description provided."}
                </Text>

                <View style={styles.durationRow}>
                    <Text style={styles.durationText}>
                        ⏱️ {item.duration_minutes} mins
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                <View style={styles.headerRow}>
                    <Text style={styles.title}>My Services</Text>
                </View>

                {isLoading && services.length === 0 ? (
                    <View style={styles.centered}>
                        <ActivityIndicator size="large" color="#007AFF" />
                    </View>
                ) : (
                    <FlatList
                        data={services}
                        keyExtractor={(item) => item.id}
                        renderItem={renderItem}
                        contentContainerStyle={styles.listContainer}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Text style={styles.emptyText}>You haven't added any services yet.</Text>
                            </View>
                        }
                    />
                )}

                {/* Floating Action Button */}
                <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
                    <Text style={styles.fabIcon}>+</Text>
                </TouchableOpacity>

                {/* Add Service Modal */}
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={modalVisible}
                    onRequestClose={() => setModalVisible(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>Add New Service</Text>

                            <Text style={styles.label}>Title</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. Men's Haircut"
                                value={title}
                                onChangeText={setTitle}
                            />

                            <Text style={styles.label}>Description</Text>
                            <TextInput
                                style={[styles.input, styles.textArea]}
                                placeholder="Briefly describe the service..."
                                value={description}
                                onChangeText={setDescription}
                                multiline
                            />

                            <Text style={styles.label}>Standard Price ($)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="40"
                                keyboardType="numeric"
                                value={standardPrice}
                                onChangeText={setStandardPrice}
                            />

                            <Text style={styles.label}>Duration (minutes)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="30"
                                keyboardType="numeric"
                                value={durationMinutes}
                                onChangeText={setDurationMinutes}
                            />

                            <View style={styles.modalButtons}>
                                <TouchableOpacity
                                    style={[styles.button, styles.cancelButton]}
                                    onPress={() => setModalVisible(false)}
                                    disabled={isLoading}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.button, styles.saveButton]}
                                    onPress={handleAddService}
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <ActivityIndicator color="#FFF" />
                                    ) : (
                                        <Text style={styles.saveButtonText}>Save</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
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
    emptyContainer: {
        paddingTop: 60,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
    },
    listContainer: {
        paddingBottom: 100,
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
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    titleText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1A1A1A',
        flex: 1,
    },
    priceText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#007AFF',
    },
    descriptionText: {
        fontSize: 14,
        color: '#666',
        marginBottom: 12,
    },
    durationRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    durationText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    fab: {
        position: 'absolute',
        right: 20,
        bottom: 30,
        width: 60,
        height: 60,
        backgroundColor: '#007AFF',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    fabIcon: {
        fontSize: 32,
        color: '#FFF',
        lineHeight: 34,
        fontWeight: '400',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '90%',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#1A1A1A',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F5F5F5',
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    textArea: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        marginBottom: 20,
    },
    button: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#F5F5F5',
        marginRight: 10,
    },
    saveButton: {
        backgroundColor: '#007AFF',
        marginLeft: 10,
    },
    cancelButtonText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '600',
    },
    saveButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
});
