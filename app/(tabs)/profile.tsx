import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Platform, ActivityIndicator, Share, Image } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { colors, spacing, typography, borderRadius, shadows } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { profileService } from '../../services/profileService';
import { supabase } from '../../lib/supabase';

import { CustomModal } from '../../components/CustomModal';
import { CustomAlertModal } from '../../components/CustomAlertModal';
import { AddPaymentMethodModal } from '../../components/AddPaymentMethodModal';
// EditProfileModal removed
import { EditPaymentMethodModal } from '../../components/EditPaymentMethodModal';
import { ShareProfileModal } from '../../components/ShareProfileModal';
import { ChangeEmailModal } from '../../components/ChangeEmailModal';

export default function ProfilePage() {
    const router = useRouter();
    const { action } = useLocalSearchParams();
    const { user, signOut } = useApp();
    const [shareModalVisible, setShareModalVisible] = useState(false);
    const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showLogoutButton, setShowLogoutButton] = useState(false);
    const [logoutVisible, setLogoutVisible] = useState(false);
    const [deleteVisible, setDeleteVisible] = useState(false);
    const [paymentModalVisible, setPaymentModalVisible] = useState(false);
    // editModalVisible removed
    const [editPaymentVisible, setEditPaymentVisible] = useState(false);
    const [selectedMethod, setSelectedMethod] = useState<any>(null);
    const [deletePaymentVisible, setDeletePaymentVisible] = useState(false);
    const [methodToDelete, setMethodToDelete] = useState<any>(null);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [infoAlertConfig, setInfoAlertConfig] = useState<{ visible: boolean; title: string; message: string; type: 'default' | 'destructive' | 'success' }>({
        visible: false, title: '', message: '', type: 'default'
    });
    const [changeEmailVisible, setChangeEmailVisible] = useState(false);

    // Timeout for loading - show logout after 10 seconds
    useEffect(() => {
        const timeout = setTimeout(() => {
            if (loading) {
                setShowLogoutButton(true);
            }
        }, 10000); // 10 seconds

        return () => clearTimeout(timeout);
    }, [loading]);

    useFocusEffect(
        useCallback(() => {
            if (user) {
                loadProfileData();
            }
        }, [user])
    );

    // Auto-trigger share modal from URL parameter
    useEffect(() => {
        if (action === 'share') {
            handleShare();
        }
    }, [action]);

    const handleShare = async () => {
        setShareModalVisible(true);
    };

    const loadProfileData = async () => {
        if (!user) return;

        try {
            const methods = await profileService.getPaymentMethods(user.id);
            setPaymentMethods(methods || []);
        } catch (error) {
            console.error('Error loading profile:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        setLogoutVisible(false);
        await signOut();
        router.replace('/login');
    };

    const handleDeleteAccount = async () => {
        setDeleteVisible(false);
        setLoading(true);

        try {
            const result = await profileService.deleteAccount();
            if (result.success) {
                await signOut();
                router.replace('/login');
            } else {
                setLoading(false);
                setInfoAlertConfig({
                    visible: true,
                    title: 'Gagal',
                    message: `Gagal menghapus akun: ${result.error || 'Terjadi kesalahan sistem.'}`,
                    type: 'destructive'
                });
            }
        } catch (error: any) {
            console.error('Delete account error:', error);
            setLoading(false);
            setInfoAlertConfig({
                visible: true,
                title: 'Error',
                message: error.message || 'Kesalahan sistem dalam penghapusan akun.',
                type: 'destructive'
            });
        }
    };
    const handleDeletePayment = (method: any) => {
        setMethodToDelete(method);
        setDeletePaymentVisible(true);
    };

    const confirmDeletePayment = async () => {
        if (!methodToDelete) return;
        setDeletePaymentVisible(false);
        const success = await profileService.deletePaymentMethod(methodToDelete.id);
        if (success) {
            loadProfileData();
            setMethodToDelete(null);
        } else {
            setInfoAlertConfig({ visible: true, title: 'Error', message: 'Gagal menghapus metode pembayaran', type: 'destructive' });
        }
    };

    const handleAvatarUpload = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                setInfoAlertConfig({ visible: true, title: 'Izin Diperlukan', message: 'Membutuhkan izin akses galeri', type: 'destructive' });
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
            });

            if (!result.canceled && result.assets[0]) {
                setUploadingAvatar(true);
                const uri = result.assets[0].uri;
                const fileName = `${user?.id}/avatar_${Date.now()}.jpg`;

                const response = await fetch(uri);
                const arrayBuffer = await response.arrayBuffer();

                const { data, error: uploadError } = await supabase.storage
                    .from('avatars')
                    .upload(fileName, arrayBuffer, {
                        contentType: 'image/jpeg',
                        upsert: true
                    });

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('avatars')
                    .getPublicUrl(fileName);

                const { error: updateError } = await supabase
                    .from('profiles')
                    .update({ avatar_url: publicUrl })
                    .eq('id', user?.id);

                if (updateError) throw updateError;

                setInfoAlertConfig({ visible: true, title: 'Sukses', message: 'Avatar berhasil diperbarui', type: 'success' });
                loadProfileData();
            }
        } catch (error) {
            console.error('Avatar upload error:', error);
            setInfoAlertConfig({ visible: true, title: 'Error', message: 'Gagal mengupload avatar', type: 'destructive' });
        } finally {
            setUploadingAvatar(false);
        }
    };

    if (loading || !user) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary.purple} />
                <Text style={styles.loadingText}>Memuat profil...</Text>

                {showLogoutButton && (
                    <View style={styles.logoutContainer}>
                        <Text style={styles.timeoutText}>
                            Terlalu lama? Mungkin ada masalah dengan sesi login.
                        </Text>
                        <Pressable style={styles.logoutButton} onPress={() => setLogoutVisible(true)}>
                            <Ionicons name="log-out-outline" size={20} color={colors.neutral.white} />
                            <Text style={styles.logoutButtonText}>Keluar & Login Ulang</Text>
                        </Pressable>
                    </View>
                )}
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#E9D5FF', '#FBCFE8']} // Global Vibrant Gradient
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Elevated Profile Card */}
                <View style={styles.profileCard}>
                    <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                    <View style={styles.avatarWrapper}>
                        <LinearGradient
                            colors={['#FFB6D9', '#C084FC']}
                            style={styles.avatarGradientBorder}
                        >
                            <View style={styles.avatarInner}>
                                {user.avatar_url ? (
                                    <Image
                                        source={{ uri: user.avatar_url }}
                                        style={{ width: '100%', height: '100%', borderRadius: 50 }}
                                    />
                                ) : (
                                    <Text style={styles.avatarFallbackText}>
                                        {user.name.charAt(0).toUpperCase()}
                                    </Text>
                                )}
                            </View>
                        </LinearGradient>
                        <Pressable
                            style={styles.cameraButton}
                            onPress={handleAvatarUpload}
                            disabled={uploadingAvatar}
                        >
                            {uploadingAvatar ? (
                                <ActivityIndicator size="small" color={colors.neutral.white} />
                            ) : (
                                <Ionicons name="camera" size={16} color={colors.neutral.white} />
                            )}
                        </Pressable>
                    </View>

                    <Text style={styles.userName}>{user.name}</Text>
                    <Text style={styles.userHandle}>@{user.username || user.email?.split('@')[0]}</Text>
                    <Text style={styles.userStats}>{user.age} Tahun • {user.gender}</Text>

                    <View style={styles.actionRow}>
                        <Pressable
                            style={[styles.actionBtn, styles.primaryBtn]}
                            onPress={() => router.push('/edit-profile')}
                        >
                            <Text style={styles.primaryBtnText}>Edit Profil</Text>
                        </Pressable>
                        <Pressable
                            style={[styles.actionBtn, styles.secondaryBtn]}
                            onPress={handleShare}
                        >
                            <Text style={styles.secondaryBtnText}>Bagikan</Text>
                        </Pressable>
                    </View>
                </View>

                {/* Payment Methods Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Metode Pembayaran</Text>
                        <Pressable
                            style={styles.addMethodButton}
                            onPress={() => setPaymentModalVisible(true)}
                        >
                            <Ionicons name="add" size={20} color={colors.neutral.white} />
                        </Pressable>
                    </View>

                    {paymentMethods.length === 0 ? (
                        <View style={styles.emptyState}>
                            <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                            <Ionicons name="card-outline" size={40} color={colors.primary.pink} style={{ opacity: 0.5 }} />
                            <Text style={styles.emptyText}>Tambahkan metode pembayaran untuk transaksi yang lebih mudah.</Text>
                            <Pressable onPress={() => setPaymentModalVisible(true)}>
                                <Text style={styles.emptyCta}>+ Tambah Metode</Text>
                            </Pressable>
                        </View>
                    ) : (
                        paymentMethods.map((method) => (
                            <View key={method.id} style={styles.paymentCard}>
                                <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                                <View style={styles.paymentIconContainer}>
                                    <Ionicons
                                        name={method.type === 'bank' ? 'card' : 'wallet'}
                                        size={20}
                                        color={colors.primary.purple}
                                    />
                                </View>
                                <View style={styles.paymentInfo}>
                                    <Text style={styles.paymentProvider}>{method.provider}</Text>
                                    <Text style={styles.paymentNumber}>{method.account_number}</Text>
                                    <Text style={styles.paymentAccountName}>{method.account_name}</Text>
                                </View>
                                <View style={styles.paymentActions}>
                                    <Pressable
                                        onPress={() => {
                                            setSelectedMethod(method);
                                            setEditPaymentVisible(true);
                                        }}
                                        style={styles.iconAction}
                                    >
                                        <Ionicons name="pencil" size={18} color={colors.neutral.gray400} />
                                    </Pressable>
                                    <Pressable
                                        onPress={() => handleDeletePayment(method)}
                                        style={styles.iconAction}
                                    >
                                        <Ionicons name="trash-outline" size={18} color={colors.error} />
                                    </Pressable>
                                </View>
                            </View>
                        ))
                    )}
                </View>

                {/* Account Settings Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Pengaturan Akun</Text>

                    <Pressable style={styles.settingsItem} onPress={() => setChangeEmailVisible(true)}>
                        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        <View style={styles.settingsIconWrapper}>
                            <Ionicons name="mail-outline" size={20} color={colors.primary.purple} />
                        </View>
                        <View style={styles.settingsInfo}>
                            <Text style={styles.settingsLabel}>Email</Text>
                            <Text style={styles.settingsValue}>{user.email || 'Belum diatur'}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.neutral.gray400} />
                    </Pressable>

                    <Pressable style={styles.settingsItem} onPress={() => router.push('/forgot-password/step1?mode=change')}>
                        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        <View style={styles.settingsIconWrapper}>
                            <Ionicons name="lock-closed-outline" size={20} color={colors.primary.purple} />
                        </View>
                        <View style={styles.settingsInfo}>
                            <Text style={styles.settingsLabel}>Password</Text>
                            <Text style={styles.settingsValue}>Klik untuk mengubah</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.neutral.gray400} />
                    </Pressable>
                </View>

                {/* Account Actions */}
                <View style={styles.accountActions}>
                    <Pressable style={styles.logoutButton} onPress={() => setLogoutVisible(true)}>
                        <Ionicons name="log-out-outline" size={20} color={colors.error} />
                        <Text style={styles.logoutText}>Keluar dari Akun</Text>
                    </Pressable>

                    <Pressable onPress={() => setDeleteVisible(true)} style={styles.deleteLink}>
                        <Text style={styles.deleteText}>Hapus Akun Permanen</Text>
                    </Pressable>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>



            <CustomAlertModal
                visible={logoutVisible}
                title="Keluar"
                message="Apakah Anda yakin ingin keluar dari akun ini?"
                confirmText="Keluar"
                type="destructive"
                icon="log-out-outline"
                onConfirm={handleLogout}
                onCancel={() => setLogoutVisible(false)}
            />

            <CustomAlertModal
                visible={deleteVisible}
                title="Hapus Akun"
                message="Apakah Anda yakin ingin menghapus akun? Tindakan ini tidak dapat dibatalkan dan semua data Anda akan hilang."
                confirmText="Hapus"
                type="destructive"
                icon="trash-outline"
                onConfirm={handleDeleteAccount}
                onCancel={() => setDeleteVisible(false)}
            />

            <AddPaymentMethodModal
                visible={paymentModalVisible}
                onClose={() => setPaymentModalVisible(false)}
                userId={user.id}
                onSuccess={loadProfileData}
            />

            {/* EditProfileModal usage removed */}

            <EditPaymentMethodModal
                visible={editPaymentVisible}
                onClose={() => {
                    setEditPaymentVisible(false);
                    setSelectedMethod(null);
                }}
                method={selectedMethod}
                onSuccess={loadProfileData}
            />

            <ShareProfileModal
                visible={shareModalVisible}
                onClose={() => setShareModalVisible(false)}
                user={user}
            />

            {/* Delete Payment Confirmation */}
            <CustomAlertModal
                visible={deletePaymentVisible}
                title="Hapus Metode Pembayaran"
                message={`Apakah Anda yakin ingin menghapus ${methodToDelete?.provider}?`}
                confirmText="Hapus"
                type="destructive"
                icon="trash-outline"
                onConfirm={confirmDeletePayment}
                onCancel={() => { setDeletePaymentVisible(false); setMethodToDelete(null); }}
            />

            {/* Info/Error Alert */}
            <CustomAlertModal
                visible={infoAlertConfig.visible}
                title={infoAlertConfig.title}
                message={infoAlertConfig.message}
                confirmText="OK"
                type={infoAlertConfig.type}
                onConfirm={() => setInfoAlertConfig(prev => ({ ...prev, visible: false }))}
                onCancel={() => setInfoAlertConfig(prev => ({ ...prev, visible: false }))}
            />

            <ChangeEmailModal
                visible={changeEmailVisible}
                onClose={() => setChangeEmailVisible(false)}
                currentEmail={user.email || ''}
                onSuccess={() => {
                    setInfoAlertConfig({ visible: true, title: 'Berhasil', message: 'Email berhasil diubah. Silakan cek email baru untuk verifikasi.', type: 'success' });
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerContainer: {
        ...shadows.sm,
        zIndex: 10,
    },
    headerGradient: {
        paddingTop: 50, // Safe area approximation, ideally construct proper safe area
        paddingBottom: 20,
        paddingHorizontal: spacing.lg,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
        textShadowColor: 'rgba(0,0,0,0.1)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    notificationButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    notificationBadge: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.primary.gold,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: spacing.md,
        paddingTop: spacing.lg,
    },
    glassBlur: {
        ...StyleSheet.absoluteFillObject,
    },
    profileCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderRadius: 24,
        padding: spacing.xl,
        alignItems: 'center',
        marginTop: spacing.md,
        marginBottom: spacing.xl,
        ...shadows.md,
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        overflow: 'hidden',
    },
    avatarWrapper: {
        marginBottom: spacing.md,
    },
    avatarGradientBorder: {
        width: 88,
        height: 88,
        borderRadius: 44,
        padding: 3,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarInner: {
        width: '100%',
        height: '100%',
        borderRadius: 44,
        backgroundColor: colors.primary.pinkLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarFallbackText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: colors.primary.purple,
    },
    cameraButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primary.purple,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.md,
    },
    userName: {
        fontSize: 22,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: 2,
    },
    userHandle: {
        fontSize: typography.fontSizes.sm,
        color: colors.primary.purple,
        marginBottom: 4,
        fontWeight: '500',
    },
    userStats: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginBottom: spacing.lg,
    },
    actionRow: {
        flexDirection: 'row',
        gap: spacing.md,
        width: '100%',
        paddingHorizontal: spacing.sm,
    },
    actionBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryBtn: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    primaryBtnText: {
        color: colors.primary.purpleDark,
        fontSize: 14,
        fontWeight: '600',
    },
    secondaryBtn: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    secondaryBtnText: {
        color: colors.primary.purple,
        fontSize: 14,
        fontWeight: '600',
    },
    section: {
        marginBottom: spacing.xl,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
        paddingHorizontal: spacing.xs,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.neutral.gray800,
    },
    addMethodButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primary.pink,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.sm,
    },
    emptyState: {
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderRadius: 20,
        padding: spacing.xl,
        alignItems: 'center',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        overflow: 'hidden',
    },
    emptyText: {
        fontSize: 13,
        color: colors.neutral.gray500,
        textAlign: 'center',
        marginTop: spacing.sm,
        marginBottom: spacing.md,
        maxWidth: '80%',
    },
    emptyCta: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary.purple,
    },
    paymentCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderRadius: 16,
        padding: spacing.md,
        marginBottom: spacing.sm,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        ...shadows.sm,
        overflow: 'hidden',
    },
    paymentIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F3E8FF', // Soft purple bg
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    paymentInfo: {
        flex: 1,
    },
    paymentProvider: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.neutral.gray900,
    },
    paymentNumber: {
        fontSize: 12,
        color: colors.neutral.gray500,
        marginTop: 2,
    },
    paymentAccountName: {
        fontSize: 12,
        color: colors.neutral.gray500,
        marginTop: 2,
        fontStyle: 'italic',
    },
    paymentActions: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    iconAction: {
        padding: 8,
    },
    accountActions: {
        gap: spacing.md,
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 100, // Pill shape
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.2)',
        backgroundColor: 'rgba(239, 68, 68, 0.05)',
    },
    logoutText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.error,
    },
    deleteLink: {
        padding: 8,
    },
    deleteText: {
        fontSize: 12,
        color: '#FCA5A5', // Muted red
    },
    // Helper styles for modals (reused)
    shareContainer: { padding: spacing.lg, alignItems: 'center' },
    shareText: { fontSize: 16, color: colors.neutral.gray600 },
    loadingText: { marginTop: spacing.md, color: colors.neutral.gray600 },
    logoutContainer: { marginTop: 40, alignItems: 'center' },
    timeoutText: { textAlign: 'center', marginBottom: 10, color: colors.neutral.gray500 },
    logoutButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.neutral.white
    },
    settingsItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        ...shadows.sm,
        overflow: 'hidden',
    },
    settingsIconWrapper: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: 'rgba(192, 132, 252, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    settingsInfo: {
        flex: 1,
        marginLeft: spacing.md,
    },
    settingsLabel: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    settingsValue: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        marginTop: 2,
    },
});
