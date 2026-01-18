import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { Header } from '../../../components/Header';
import { colors, spacing, typography, borderRadius } from '../../../constants/theme';
import { useApp } from '../../../context/AppContext';
import { useAlert } from '../../../components/CustomAlert';
import { groupService } from '../../../services/groupService';
import { supabase } from '../../../lib/supabase';

export default function EditGroupPage() {
    const { id, memberOnly } = useLocalSearchParams();
    const router = useRouter();
    const { groups, transactions, user } = useApp();
    const { showAlert } = useAlert();

    const isMemberOnlyMode = memberOnly === 'true';

    const group = groups.find(g => g.id === id);

    // Check if there are verified contributions
    const hasVerifiedContributions = transactions.some(
        t => t.groupId === id && t.status === 'verified'
    );

    // Form state
    const [name, setName] = useState('');
    const [target, setTarget] = useState('');
    const [deadline, setDeadline] = useState('');
    const [distributionType, setDistributionType] = useState<'equal' | 'by_contribution'>('equal');
    const [caption, setCaption] = useState('');
    const [paymentProvider, setPaymentProvider] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [accountName, setAccountName] = useState('');
    const [mediaItems, setMediaItems] = useState<{ id: string; url: string; uploader_id: string }[]>([]);
    const [uploading, setUploading] = useState(false);

    // Check if current user is admin
    const isAdmin = group?.admin_id === user?.id;

    const isTargetReached = (group?.current_amount || 0) >= (group?.target_amount || 1);

    // Initialize form with group data
    useEffect(() => {
        if (group) {
            setName(group.title);
            setTarget(group.target_amount?.toString() || '');
            setDeadline(group.deadline || '');
            setDistributionType(group.distribution_type as 'equal' | 'by_contribution');
            setCaption(group.caption || '');
            // Check if adminPaymentMethod exists, otherwise safe access
            const paymentInfo = (group as any).adminPaymentMethod;
            setPaymentProvider(paymentInfo?.provider || '');
            setAccountNumber(paymentInfo?.accountNumber || '');
            setAccountName(paymentInfo?.accountName || '');
        }
    }, [group]);

    // Load existing media
    useEffect(() => {
        if (id) {
            loadMedia();
        }
    }, [id]);

    const loadMedia = async () => {
        try {
            const mediaData = await groupService.getGroupMedia(id as string);
            if (mediaData) {
                setMediaItems(mediaData.map((m: any) => ({
                    id: m.id,
                    url: m.media_url,
                    uploader_id: m.uploader_id || m.user_id
                })));
            }
        } catch (error) {
            console.error('Error loading media:', error);
        }
    };

    const handleAddMedia = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                setUploading(true);
                const uri = result.assets[0].uri;

                // Upload to Supabase Storage
                const fileName = `group_${id}_${Date.now()}.jpg`;
                const response = await fetch(uri);
                const arrayBuffer = await response.arrayBuffer();

                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('group_media')
                    .upload(fileName, arrayBuffer, {
                        contentType: 'image/jpeg',
                        upsert: false
                    });

                if (uploadError) {
                    throw uploadError;
                }

                const { data: { publicUrl } } = supabase.storage
                    .from('group_media')
                    .getPublicUrl(fileName);

                // Add to group_media table and get the created record
                const newMediaId = await groupService.addGroupMedia(id as string, user?.id || '', publicUrl, 'image');

                setMediaItems(prev => [...prev, {
                    id: newMediaId || `temp_${Date.now()}`,
                    url: publicUrl,
                    uploader_id: user?.id || ''
                }]);
                showAlert({
                    title: 'Sukses',
                    message: 'Foto berhasil ditambahkan',
                    icon: 'success',
                });
            }
        } catch (error) {
            console.error('Error adding media:', error);
            showAlert({
                title: 'Error',
                message: 'Gagal menambahkan foto',
                icon: 'error',
            });
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteMedia = async (mediaItem: { id: string; url: string; uploader_id: string }) => {
        // Check permission: admin can delete any, member can only delete own
        if (!isAdmin && mediaItem.uploader_id !== user?.id) {
            showAlert({
                title: 'Tidak Diizinkan',
                message: 'Anda hanya dapat menghapus foto yang Anda unggah sendiri.',
                icon: 'error',
            });
            return;
        }

        try {
            const success = await groupService.deleteGroupMedia(mediaItem.id);
            if (success) {
                setMediaItems(prev => prev.filter(m => m.id !== mediaItem.id));
                showAlert({
                    title: 'Sukses',
                    message: 'Foto berhasil dihapus',
                    icon: 'success',
                });
            } else {
                throw new Error('Failed to delete');
            }
        } catch (error) {
            console.error('Error deleting media:', error);
            showAlert({
                title: 'Error',
                message: 'Gagal menghapus foto',
                icon: 'error',
            });
        }
    };

    // Check if user can delete a specific media item
    const canDeleteMedia = (mediaItem: { uploader_id: string }) => {
        return isAdmin || mediaItem.uploader_id === user?.id;
    };

    if (!group) {
        return (
            <View style={styles.container}>
                <Header title="Edit Grup" showBack />
                <View style={styles.centerContent}>
                    <Text>Grup tidak ditemukan</Text>
                </View>
            </View>
        );
    }


    const handleSubmit = async () => {
        if (isMemberOnlyMode) {
            // Members only add media, no form submit
            showAlert({
                title: 'Sukses',
                message: 'Foto berhasil ditambahkan!',
                icon: 'success',
                buttons: [
                    { text: 'OK', onPress: () => router.back() }
                ]
            });
            return;
        }

        if (!name.trim()) {
            showAlert({
                title: 'Error',
                message: 'Mohon isi nama grup.',
                icon: 'error',
            });
            return;
        }

        const targetAmount = parseInt(target.replace(/[^0-9]/g, ''));

        // Format saving destination
        const savingDestination = paymentProvider && accountNumber
            ? `${paymentProvider} - ${accountNumber}${accountName ? ` (${accountName})` : ''}`
            : null;

        const success = await groupService.updateGroup(group!.id, {
            title: name.trim(),
            target_amount: targetAmount,
            deadline: deadline || undefined,
            distribution_type: distributionType,
            caption: caption.trim() || undefined,
            saving_destination: savingDestination,
        });

        if (success) {
            showAlert({
                title: 'Sukses',
                message: 'Grup berhasil diperbarui!',
                icon: 'success',
                buttons: [
                    { text: 'OK', onPress: () => router.back() }
                ]
            });
        } else {
            showAlert({
                title: 'Error',
                message: 'Gagal memperbarui grup',
                icon: 'error',
            });
        }
    };

    // Member-only mode: Show only media editing
    if (isMemberOnlyMode) {
        return (
            <View style={styles.container}>
                <Header title="Tambah Foto Grup" showBack />
                <ScrollView style={styles.content}>
                    <Text style={styles.sectionTitle}>Foto Grup</Text>
                    <Text style={styles.helperText}>Tambahkan foto untuk carousel grup</Text>

                    <View style={styles.mediaGrid}>
                        {mediaItems.map((item) => (
                            <View key={item.id} style={styles.mediaItem}>
                                <Image source={{ uri: item.url }} style={styles.mediaImage} />
                                {canDeleteMedia(item) && (
                                    <Pressable
                                        style={styles.deleteMediaButton}
                                        onPress={() => handleDeleteMedia(item)}
                                    >
                                        <Ionicons name="close-circle" size={24} color={colors.error} />
                                    </Pressable>
                                )}
                            </View>
                        ))}
                        <Pressable
                            style={styles.addMediaButton}
                            onPress={handleAddMedia}
                            disabled={uploading}
                        >
                            {uploading ? (
                                <Text style={styles.uploadingText}>...</Text>
                            ) : (
                                <>
                                    <Ionicons name="add" size={32} color={colors.primary.purple} />
                                    <Text style={styles.addMediaText}>Tambah</Text>
                                </>
                            )}
                        </Pressable>
                    </View>

                    <Pressable style={styles.submitButton} onPress={() => router.back()}>
                        <Ionicons name="checkmark" size={20} color={colors.neutral.white} />
                        <Text style={styles.submitButtonText}>Selesai</Text>
                    </Pressable>
                </ScrollView>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Header title="Edit Grup" showBack />

            <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
                {/* Media Section - Available to all */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Foto Grup</Text>
                    <View style={styles.mediaGrid}>
                        {mediaItems.map((item) => (
                            <View key={item.id} style={styles.mediaItem}>
                                <Image source={{ uri: item.url }} style={styles.mediaImage} />
                                {canDeleteMedia(item) && (
                                    <Pressable
                                        style={styles.deleteMediaButton}
                                        onPress={() => handleDeleteMedia(item)}
                                    >
                                        <Ionicons name="close-circle" size={24} color={colors.error} />
                                    </Pressable>
                                )}
                            </View>
                        ))}
                        <Pressable
                            style={styles.addMediaButton}
                            onPress={handleAddMedia}
                            disabled={uploading}
                        >
                            {uploading ? (
                                <Text style={styles.uploadingText}>...</Text>
                            ) : (
                                <>
                                    <Ionicons name="add" size={24} color={colors.primary.purple} />
                                    <Text style={styles.addMediaText}>Tambah</Text>
                                </>
                            )}
                        </Pressable>
                    </View>
                </View>

                {/* Group Title */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Nama Grup</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Nama grup"
                        value={name}
                        onChangeText={setName}
                    />
                </View>

                {/* Target Amount */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Target Tabungan (Rp)</Text>
                    <TextInput
                        style={[styles.input, isTargetReached && styles.inputDisabled]}
                        placeholder="Target"
                        value={target}
                        onChangeText={setTarget}
                        keyboardType="numeric"
                        editable={!isTargetReached}
                    />
                    {isTargetReached && (
                        <Text style={styles.helperText}>Target tidak dapat diubah setelah tercapai</Text>
                    )}
                </View>

                {/* Deadline */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Deadline</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="YYYY-MM-DD"
                        value={deadline}
                        onChangeText={setDeadline}
                    />
                </View>

                {/* Distribution System - Locked to Equal */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Sistem Pembagian</Text>
                    <View style={[styles.distributionOption, styles.distributionOptionSelected]}>
                        <Ionicons
                            name="git-compare"
                            size={24}
                            color={colors.primary.purple}
                        />
                        <Text style={[styles.distributionOptionText, styles.distributionOptionTextSelected]}>
                            Dibagi Rata
                        </Text>
                        <Text style={styles.distributionOptionDesc}>
                            Total dibagi sama rata ke semua anggota
                        </Text>
                    </View>
                    <Text style={styles.helperText}>
                        Sistem pembagian grup ini adalah dibagi rata ke semua anggota.
                    </Text>
                </View>

                {/* Admin Payment Method */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Rekening Tujuan (Admin)</Text>
                    <TextInput
                        style={[styles.input, { marginBottom: spacing.sm }]}
                        placeholder="Nama Bank/E-Wallet"
                        value={paymentProvider}
                        onChangeText={setPaymentProvider}
                    />
                    <TextInput
                        style={[styles.input, { marginBottom: spacing.sm }]}
                        placeholder="Nomor Rekening"
                        value={accountNumber}
                        onChangeText={setAccountNumber}
                        keyboardType="numeric"
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Nama Pemilik"
                        value={accountName}
                        onChangeText={setAccountName}
                    />
                </View>

                {/* Caption */}
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Deskripsi</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Deskripsi grup"
                        value={caption}
                        onChangeText={setCaption}
                        multiline
                        numberOfLines={3}
                    />
                </View>

                {/* Submit */}
                <Pressable style={styles.submitButton} onPress={handleSubmit}>
                    <Ionicons name="save" size={20} color={colors.neutral.white} />
                    <Text style={styles.submitButtonText}>Simpan Perubahan</Text>
                </Pressable>

                <View style={{ height: spacing.xl }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.gray50,
    },
    centerContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl,
    },
    errorText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray600,
        marginTop: spacing.md,
        textAlign: 'center',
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
    input: {
        backgroundColor: colors.neutral.white,
        borderWidth: 1,
        borderColor: colors.neutral.gray300,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
    },
    inputDisabled: {
        backgroundColor: colors.neutral.gray100,
        color: colors.neutral.gray500,
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    warningBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        padding: spacing.sm,
        borderRadius: borderRadius.md,
        marginBottom: spacing.sm,
        gap: spacing.xs,
    },
    warningText: {
        flex: 1,
        fontSize: typography.fontSizes.xs,
        color: colors.primary.gold,
    },
    distributionOptions: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    distributionOption: {
        flex: 1,
        backgroundColor: colors.neutral.white,
        borderWidth: 1,
        borderColor: colors.neutral.gray300,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        alignItems: 'center',
    },
    distributionOptionSelected: {
        borderColor: colors.primary.purple,
        backgroundColor: colors.primary.pinkLight,
    },
    distributionOptionDisabled: {
        opacity: 0.5,
    },
    distributionOptionText: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.gray700,
        marginTop: spacing.xs,
        textAlign: 'center',
    },
    distributionOptionTextSelected: {
        color: colors.primary.purple,
    },
    distributionOptionDesc: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        textAlign: 'center',
        marginTop: 2,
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
    sectionTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.xs,
    },
    helperText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        marginBottom: spacing.md,
    },
    mediaGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.lg,
    },
    mediaItem: {
        width: 100,
        height: 100,
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
    },
    mediaImage: {
        width: '100%',
        height: '100%',
    },
    addMediaButton: {
        width: 100,
        height: 100,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.neutral.gray50,
        borderWidth: 2,
        borderColor: colors.neutral.gray200,
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
    },
    uploadingText: {
        fontSize: typography.fontSizes.xl,
        color: colors.primary.purple,
    },
    addMediaText: {
        fontSize: typography.fontSizes.xs,
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.medium as any,
    },
    deleteMediaButton: {
        position: 'absolute',
        top: 4,
        right: 4,
        backgroundColor: colors.neutral.white,
        borderRadius: 12,
    },
});
