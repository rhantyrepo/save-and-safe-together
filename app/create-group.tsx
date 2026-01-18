import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Image, ActivityIndicator, Platform, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Header } from '../components/Header';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { useAlert } from '../components/CustomAlert';
import { groupService } from '../services/groupService';
import { profileService } from '../services/profileService';
import { FriendSelectionModal } from '../components/FriendSelectionModal';

export default function CreateGroupPage() {
    const router = useRouter();
    const { user, loadGroups } = useApp(); // Destructure loadGroups
    const { showAlert } = useAlert();

    // Form state
    const [name, setName] = useState('');
    const [target, setTarget] = useState('');
    const [deadline, setDeadline] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [distributionType, setDistributionType] = useState<'equal' | 'by_contribution'>('equal');
    const [caption, setCaption] = useState('');
    const [media, setMedia] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);

    // Admin payment method
    const [userPaymentMethods, setUserPaymentMethods] = useState<any[]>([]);
    const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState('');
    const [showPaymentMethodPicker, setShowPaymentMethodPicker] = useState(false);

    // Member invites
    const [inviteModalVisible, setInviteModalVisible] = useState(false);
    const [selectedFriends, setSelectedFriends] = useState<string[]>([]);

    // Load user payment methods
    useEffect(() => {
        if (user) {
            loadPaymentMethods();
        }
    }, [user]);

    const loadPaymentMethods = async () => {
        try {
            const methods = await profileService.getPaymentMethods(user!.id);
            setUserPaymentMethods(methods || []);
        } catch (error) {
            console.error('Error loading payment methods:', error);
        }
    };

    const getSelectedPaymentMethod = () => {
        return userPaymentMethods.find(m => m.id === selectedPaymentMethodId);
    };

    const handleAddMedia = async () => {
        try {
            // Request permissions
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (status !== 'granted') {
                showAlert({
                    title: 'Izin Diperlukan',
                    message: 'Aplikasi memerlukan izin akses galeri untuk menambahkan media.',
                    icon: 'error',
                });
                return;
            }

            // Launch image picker
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                setMedia(prev => [...prev, result.assets[0].uri]);
            }
        } catch (error) {
            console.error('Error picking image:', error);
            showAlert({
                title: 'Error',
                message: 'Gagal memilih gambar.',
                icon: 'error',
            });
        }
    };

    const handleRemoveMedia = (index: number) => {
        setMedia(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async () => {
        if (!name.trim()) {
            showAlert({
                title: 'Error',
                message: 'Mohon isi nama grup.',
                icon: 'error',
            });
            return;
        }

        if (!target.trim()) {
            showAlert({
                title: 'Error',
                message: 'Mohon isi target tabungan.',
                icon: 'error',
            });
            return;
        }

        // Validate payment method selection (Mandatory as per user feedback)
        if (!selectedPaymentMethodId) {
            showAlert({
                title: 'Error',
                message: 'Mohon pilih rekening tujuan untuk menerima tabungan.',
                icon: 'error',
            });
            return;
        }

        if (!user) {
            showAlert({
                title: 'Error',
                message: 'User tidak ditemukan.',
                icon: 'error',
            });
            return;
        }

        const targetAmount = parseInt(target.replace(/[^0-9]/g, ''));
        const selectedMethod = getSelectedPaymentMethod();

        setLoading(true);
        try {
            // Use provided deadline or default to a far future date
            const finalDeadline = deadline || '2099-12-31';

            const groupPayload = {
                title: name.trim(),
                target_amount: targetAmount,
                deadline: finalDeadline,
                distribution_type: distributionType === 'equal' ? 'Equal' : 'Contribution',
                caption: caption.trim() || null,
                saving_destination: selectedMethod ? `${selectedMethod.provider} - ${selectedMethod.account_number}` : null,
                status: 'active',
            };

            console.log('Attempting to create group with payload (corrected):', groupPayload);

            const newGroup = await groupService.createGroup(user.id, groupPayload);

            if (newGroup) {
                console.log('Group created successfully:', newGroup.id);

                // Membership is handled by DB trigger 'on_group_created'
                // We only need to add media if any
                if (media.length > 0) {
                    console.log('Adding group media:', media.length, 'items');
                    for (const uri of media) {
                        try {
                            await groupService.addGroupMedia(newGroup.id, user.id, uri);
                        } catch (mediaErr) {
                            console.error('Error adding media item:', mediaErr);
                        }
                    }
                }

                // Handle friend invites
                if (selectedFriends.length > 0) {
                    console.log('Inviting friends:', selectedFriends.length);
                    // Use parallel execution for speed
                    await Promise.all(selectedFriends.map(friendId =>
                        groupService.requestJoinGroup(newGroup.id, friendId, 'invited')
                            .catch(err => console.error(`Failed to invite ${friendId}:`, err))
                    ));
                }

                await loadGroups(); // Fix: Refresh group list

                showAlert({
                    title: 'Sukses',
                    message: 'Grup berhasil dibuat!',
                    icon: 'success',
                });
                router.replace(`/group/${newGroup.id}`); // Navigate to the new group page
            } else {
                throw new Error('Gagal menyimpan data grup ke database.');
            }
        } catch (error: any) {
            console.error('Error creating group:', error);
            showAlert({
                title: 'Error',
                message: `Gagal membuat grup: ${error.message || 'Terjadi kesalahan sistem.'}`,
                icon: 'error',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#E9D5FF', '#FBCFE8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            <Header title="Buat Grup Baru" showBack />

            <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
                {/* Group Title */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Nama Grup <Text style={styles.required}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Contoh: Liburan Bali 2025"
                        value={name}
                        onChangeText={setName}
                    />
                </View>

                {/* Target Amount */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Target Tabungan (Rp) <Text style={styles.required}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Contoh: 5.000.000"
                        value={target}
                        onChangeText={(text) => {
                            // Remove non-numeric characters
                            const numeric = text.replace(/[^0-9]/g, '');
                            // Add thousand separators
                            const formatted = numeric.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
                            setTarget(formatted);
                        }}
                        keyboardType="numeric"
                    />
                </View>

                {/* Deadline */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Deadline</Text>
                    <Pressable
                        style={styles.dateButton}
                        onPress={() => setShowDatePicker(true)}
                    >
                        <Ionicons name="calendar-outline" size={20} color={colors.neutral.gray600} />
                        <Text style={styles.dateButtonText}>
                            {deadline || 'Pilih tanggal deadline'}
                        </Text>
                    </Pressable>
                    {showDatePicker && (
                        <DateTimePicker
                            value={selectedDate}
                            mode="date"
                            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                            minimumDate={new Date()}
                            onChange={(event, date) => {
                                setShowDatePicker(Platform.OS === 'ios');
                                if (date) {
                                    setSelectedDate(date);
                                    // Format date as YYYY-MM-DD
                                    const formatted = date.toISOString().split('T')[0];
                                    setDeadline(formatted);
                                }
                            }}
                        />
                    )}
                </View>

                {/* Add Members */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Anggota</Text>
                    <Pressable
                        style={styles.dateButton}
                        onPress={() => setInviteModalVisible(true)}
                    >
                        <Ionicons name="people-outline" size={20} color={colors.neutral.gray600} />
                        <Text style={styles.dateButtonText}>
                            {selectedFriends.length > 0
                                ? `${selectedFriends.length} Teman Dipilih`
                                : 'Undang Teman'}
                        </Text>
                        <Ionicons name="add-circle-outline" size={20} color={colors.primary.purple} />
                    </Pressable>
                </View>

                {/* Distribution System - Two Options */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Sistem Pembagian</Text>
                    <View style={styles.distributionOptions}>
                        <Pressable
                            style={[
                                styles.distributionOption,
                                distributionType === 'equal' && styles.distributionOptionSelected
                            ]}
                            onPress={() => setDistributionType('equal')}
                        >
                            <Ionicons
                                name="git-compare"
                                size={24}
                                color={distributionType === 'equal' ? colors.primary.purple : colors.neutral.gray400}
                            />
                            <Text style={[
                                styles.distributionOptionText,
                                distributionType === 'equal' && styles.distributionOptionTextSelected
                            ]}>
                                Dibagi Rata
                            </Text>
                            <Text style={styles.distributionOptionDesc}>
                                Total dibagi sama rata ke semua anggota
                            </Text>
                        </Pressable>
                        <Pressable
                            style={[
                                styles.distributionOption,
                                distributionType === 'by_contribution' && styles.distributionOptionSelected
                            ]}
                            onPress={() => setDistributionType('by_contribution')}
                        >
                            <Ionicons
                                name="calculator"
                                size={24}
                                color={distributionType === 'by_contribution' ? colors.primary.purple : colors.neutral.gray400}
                            />
                            <Text style={[
                                styles.distributionOptionText,
                                distributionType === 'by_contribution' && styles.distributionOptionTextSelected
                            ]}>
                                Per Kontribusi
                            </Text>
                            <Text style={styles.distributionOptionDesc}>
                                Sesuai kontribusi masing-masing
                            </Text>
                        </Pressable>
                    </View>
                </View>

                {/* Saving Destination (Admin Payment Method) */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Rekening Tujuan (Admin) <Text style={styles.required}>*</Text></Text>
                    <Text style={styles.helperText}>Rekening ini akan ditampilkan ke anggota saat menabung</Text>

                    <Pressable
                        style={styles.dropdownButton}
                        onPress={() => setShowPaymentMethodPicker(true)}
                    >
                        <Text style={[
                            styles.dropdownText,
                            !selectedPaymentMethodId && styles.dropdownPlaceholder
                        ]}>
                            {selectedPaymentMethodId
                                ? `${getSelectedPaymentMethod()?.provider} - ${getSelectedPaymentMethod()?.account_number}`
                                : 'Pilih Rekening'}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color={colors.neutral.gray500} />
                    </Pressable>

                    {userPaymentMethods.length === 0 && (
                        <Text style={styles.warningText}>
                            Belum ada metode pembayaran. Tambahkan di halaman profil terlebih dahulu.
                        </Text>
                    )}
                </View>

                {/* Caption */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Deskripsi</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Tujuan tabungan ini..."
                        value={caption}
                        onChangeText={setCaption}
                        multiline
                        numberOfLines={3}
                    />
                </View>

                {/* Media */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Media</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaScroll}>
                        {media.map((uri, index) => (
                            <View key={index} style={styles.mediaItem}>
                                <Image source={{ uri }} style={styles.mediaImage} />
                                <Pressable
                                    style={styles.mediaRemove}
                                    onPress={() => handleRemoveMedia(index)}
                                >
                                    <Ionicons name="close" size={16} color={colors.neutral.white} />
                                </Pressable>
                            </View>
                        ))}
                        <Pressable style={styles.addMediaButton} onPress={handleAddMedia}>
                            <Ionicons name="add" size={32} color={colors.neutral.gray400} />
                            <Text style={styles.addMediaText}>Tambah</Text>
                        </Pressable>
                    </ScrollView>
                </View>

                {/* Submit */}
                <Pressable
                    style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color={colors.neutral.white} />
                    ) : (
                        <>
                            <Ionicons name="add-circle" size={20} color={colors.neutral.white} />
                            <Text style={styles.submitButtonText}>Buat Grup</Text>
                        </>
                    )}
                </Pressable>

                <View style={{ height: spacing.xl }} />
            </ScrollView>

            {/* Payment Method Picker Modal */}
            <Modal
                visible={showPaymentMethodPicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowPaymentMethodPicker(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setShowPaymentMethodPicker(false)}
                >
                    <Pressable style={styles.pickerContainer} onPress={(e) => e.stopPropagation()}>
                        <View style={styles.pickerHeader}>
                            <Text style={styles.pickerTitle}>Pilih Rekening</Text>
                            <Pressable onPress={() => setShowPaymentMethodPicker(false)}>
                                <Ionicons name="close" size={24} color={colors.neutral.gray600} />
                            </Pressable>
                        </View>
                        <ScrollView style={styles.pickerList}>
                            {userPaymentMethods.map((method) => (
                                <Pressable
                                    key={method.id}
                                    style={[
                                        styles.pickerItem,
                                        selectedPaymentMethodId === method.id && styles.pickerItemSelected
                                    ]}
                                    onPress={() => {
                                        setSelectedPaymentMethodId(method.id);
                                        setShowPaymentMethodPicker(false);
                                    }}
                                >
                                    <View style={styles.pickerItemContent}>
                                        <Text style={styles.pickerItemProvider}>{method.provider}</Text>
                                        <Text style={styles.pickerItemNumber}>{method.account_number}</Text>
                                        <Text style={styles.pickerItemName}>{method.account_name}</Text>
                                    </View>
                                    {selectedPaymentMethodId === method.id && (
                                        <Ionicons name="checkmark-circle" size={24} color={colors.primary.purple} />
                                    )}
                                </Pressable>
                            ))}
                        </ScrollView>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* Friend Selection Modal */}
            <FriendSelectionModal
                visible={inviteModalVisible}
                onClose={() => setInviteModalVisible(false)}
                onInvite={(friendIds) => {
                    setSelectedFriends(friendIds);
                    // Modal closes automatically inside component or here?
                    // Component calls onInvite then checks? No, Component calls onInvite then onClose.
                    // But here we just set state.
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: spacing.lg,
    },
    formGroup: {
        marginBottom: spacing.lg,
    },
    label: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginBottom: spacing.xs,
    },
    required: {
        color: colors.error,
    },
    helperText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginBottom: spacing.sm,
    },
    input: {
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
    },
    dateButton: {
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    dateButtonText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    distributionOptions: {
        gap: spacing.sm,
    },
    distributionOption: {
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
    },
    distributionOptionSelected: {
        borderColor: colors.primary.purple,
        backgroundColor: colors.primary.pinkLight,
    },
    distributionOptionText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginTop: spacing.xs,
    },
    distributionOptionTextSelected: {
        color: colors.primary.purple,
    },
    distributionOptionDesc: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginTop: 2,
    },
    mediaScroll: {
        flexDirection: 'row',
    },
    mediaItem: {
        marginRight: spacing.sm,
        position: 'relative',
    },
    mediaImage: {
        width: 80,
        height: 80,
        borderRadius: borderRadius.md,
    },
    mediaRemove: {
        position: 'absolute',
        top: -8,
        right: -8,
        backgroundColor: colors.error,
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addMediaButton: {
        width: 80,
        height: 80,
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addMediaText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray400,
    },
    submitButton: {
        flexDirection: 'row',
        backgroundColor: colors.primary.purple,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        marginTop: spacing.md,
    },
    submitButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    dropdownButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
    },
    dropdownText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
        flex: 1,
    },
    dropdownPlaceholder: {
        color: colors.neutral.gray400,
    },
    warningText: {
        fontSize: typography.fontSizes.xs,
        color: colors.warning,
        marginTop: spacing.sm,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    pickerContainer: {
        backgroundColor: colors.neutral.white,
        borderTopLeftRadius: borderRadius['2xl'],
        borderTopRightRadius: borderRadius['2xl'],
        maxHeight: '70%',
        ...shadows.lg,
    },
    pickerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.gray200,
    },
    pickerTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    pickerList: {
        maxHeight: 400,
    },
    pickerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.gray100,
    },
    pickerItemSelected: {
        backgroundColor: colors.primary.pinkLight,
    },
    pickerItemContent: {
        flex: 1,
    },
    pickerItemProvider: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        marginBottom: 2,
    },
    pickerItemNumber: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        marginBottom: 2,
    },
    pickerItemName: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
    },
});
