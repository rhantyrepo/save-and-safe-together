import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, Image, Clipboard } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { formatCurrency } from '../utils/currency';
import { profileService } from '../services/profileService';
import { CustomAlertModal } from './CustomAlertModal';
import { Avatar } from './Avatar';

interface AdminUploadWithdrawalProofModalProps {
    visible: boolean;
    onClose: () => void;
    members: any[];
    distributionAmounts: { [key: string]: number };
    onSubmit: (proofs: { memberId: string; amount: number; proofUrl: string }[]) => void;
    loading?: boolean;
}

export const AdminUploadWithdrawalProofModal = ({
    visible,
    onClose,
    members,
    distributionAmounts,
    onSubmit,
    loading = false
}: AdminUploadWithdrawalProofModalProps) => {
    const [currentMemberIndex, setCurrentMemberIndex] = useState(0);
    const [proofs, setProofs] = useState<{ [key: string]: string }>({});
    const [memberPaymentMethods, setMemberPaymentMethods] = useState<{ [key: string]: any }>({});
    const [alertConfig, setAlertConfig] = useState<{ visible: boolean; title: string; message: string; type: 'default' | 'destructive' | 'success' }>({
        visible: false,
        title: '',
        message: '',
        type: 'default'
    });
    const [showCopyAlert, setShowCopyAlert] = useState(false);

    const showAlert = (title: string, message: string, type: 'default' | 'destructive' | 'success' = 'default') => {
        setAlertConfig({ visible: true, title, message, type });
    };

    const hideAlert = () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    };

    const currentMember = members[currentMemberIndex];
    const currentAmount = distributionAmounts[currentMember?.user_id] || 0;
    const currentProof = proofs[currentMember?.user_id];
    const currentPaymentMethod = memberPaymentMethods[currentMember?.user_id];

    useEffect(() => {
        if (visible && members.length > 0) {
            loadAllMemberPaymentMethods();
        }
    }, [visible, members]);

    const loadAllMemberPaymentMethods = async () => {
        console.log('[AdminUpload] Loading payment methods for members:', members.map(m => ({ id: m.user_id, name: m.profiles?.full_name })));
        const methods: { [key: string]: any } = {};
        for (const member of members) {
            try {
                const paymentMethods = await profileService.getPaymentMethods(member.user_id);
                console.log(`[AdminUpload] Payment methods for ${member.user_id}:`, paymentMethods);
                if (paymentMethods && paymentMethods.length > 0) {
                    methods[member.user_id] = paymentMethods[0]; // Use first payment method
                }
            } catch (error) {
                console.error('Error fetching payment method for member:', member.user_id, error);
            }
        }
        console.log('[AdminUpload] Final memberPaymentMethods:', methods);
        setMemberPaymentMethods(methods);
    };

    const handlePickImage = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (status !== 'granted') {
                showAlert('Izin Diperlukan', 'Aplikasi memerlukan izin akses galeri untuk mengunggah bukti transfer.', 'destructive');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.8,
            });

            if (!result.canceled && result.assets[0]) {
                setProofs(prev => ({
                    ...prev,
                    [currentMember.user_id]: result.assets[0].uri
                }));
            }
        } catch (error) {
            console.error('Error picking image:', error);
            showAlert('Error', 'Gagal memilih gambar', 'destructive');
        }
    };

    const handleNext = () => {
        if (!currentProof) {
            showAlert('Bukti Transfer Diperlukan', 'Mohon upload bukti transfer terlebih dahulu', 'destructive');
            return;
        }

        if (currentMemberIndex < members.length - 1) {
            setCurrentMemberIndex(prev => prev + 1);
        } else {
            // All members done, submit all proofs
            const allProofs = members.map(member => ({
                memberId: member.user_id,
                amount: distributionAmounts[member.user_id],
                proofUrl: proofs[member.user_id]
            }));
            onSubmit(allProofs);
        }
    };

    const handlePrevious = () => {
        if (currentMemberIndex > 0) {
            setCurrentMemberIndex(prev => prev - 1);
        }
    };

    if (!visible || !currentMember) return null;

    const profile = (currentMember as any).profiles;
    const progress = currentMemberIndex + 1;
    const total = members.length;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />

                <LinearGradient
                    colors={gradients.card}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.modalContent}
                >
                    <View style={styles.header}>
                        <Text style={styles.title}>Upload Bukti Transfer</Text>
                        <Pressable onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.neutral.white} />
                        </Pressable>
                    </View>

                    <View style={styles.progressIndicator}>
                        <Text style={styles.progressText}>Anggota {progress} dari {total}</Text>
                        <View style={styles.progressBar}>
                            <View style={[styles.progressFill, { width: `${(progress / total) * 100}%` }]} />
                        </View>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                        <View style={styles.memberCard}>
                            <Avatar
                                avatarUrl={profile?.avatar_url}
                                name={profile?.full_name || '?'}
                                size={50}
                            />
                            <View style={styles.memberInfo}>
                                <Text style={styles.memberName}>{profile?.full_name || 'Anggota'}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <Text style={styles.memberAmount}>{formatCurrency(currentAmount)}</Text>
                                    <Pressable
                                        style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: 6, borderRadius: 6 }}
                                        onPress={() => {
                                            Clipboard.setString(currentAmount.toString());
                                            setShowCopyAlert(true);
                                        }}
                                    >
                                        <Ionicons name="copy-outline" size={16} color={colors.neutral.white} />
                                    </Pressable>
                                </View>
                            </View>
                        </View>

                        {/* Payment Method Info */}
                        <View style={styles.paymentMethodCard}>
                            <Text style={styles.paymentMethodLabel}>Tujuan Transfer</Text>
                            {currentPaymentMethod ? (
                                <View style={styles.paymentMethodInfo}>
                                    <View style={styles.providerBadge}>
                                        <Ionicons name="wallet-outline" size={14} color={colors.primary.purple} />
                                        <Text style={styles.providerText}>{currentPaymentMethod.provider}</Text>
                                    </View>
                                    <Pressable
                                        style={styles.accountNumberContainer}
                                        onPress={() => {
                                            Clipboard.setString(currentPaymentMethod.account_number);
                                            setShowCopyAlert(true);
                                            setTimeout(() => setShowCopyAlert(false), 2000);
                                        }}
                                    >
                                        <Text style={styles.accountNumber}>{currentPaymentMethod.account_number}</Text>
                                        <Ionicons name="copy-outline" size={16} color={colors.primary.purple} />
                                    </Pressable>
                                    <Text style={styles.accountName}>a.n. {currentPaymentMethod.account_name}</Text>
                                </View>
                            ) : (
                                <View style={styles.noPaymentMethod}>
                                    <Ionicons name="alert-circle-outline" size={20} color={colors.warning} />
                                    <Text style={styles.noPaymentMethodText}>Anggota belum mengatur metode pembayaran</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.uploadSection}>
                            <Text style={styles.label}>Bukti Transfer</Text>
                            {currentProof ? (
                                <View style={styles.imagePreview}>
                                    <Image source={{ uri: currentProof }} style={styles.proofImage} />
                                    <Pressable
                                        style={styles.changeImageButton}
                                        onPress={handlePickImage}
                                    >
                                        <Ionicons name="camera" size={16} color={colors.neutral.white} />
                                        <Text style={styles.changeImageText}>Ganti</Text>
                                    </Pressable>
                                </View>
                            ) : (
                                <Pressable style={styles.uploadButton} onPress={handlePickImage}>
                                    <Ionicons name="cloud-upload-outline" size={32} color={colors.primary.purple} />
                                    <Text style={styles.uploadText}>Upload Bukti Transfer</Text>
                                    <Text style={styles.uploadHint}>JPG, PNG (Max 5MB)</Text>
                                </Pressable>
                            )}
                        </View>

                        <View style={styles.infoCard}>
                            <Ionicons name="checkmark-circle" size={20} color={colors.primary.purpleDark} />
                            <Text style={styles.infoText}>
                                Pastikan bukti transfer jelas dan menampilkan nominal yang sesuai.
                            </Text>
                        </View>
                    </ScrollView>

                    <View style={styles.footer}>
                        <View style={styles.navigationButtons}>
                            {currentMemberIndex > 0 && (
                                <Pressable style={styles.secondaryButton} onPress={handlePrevious}>
                                    <Ionicons name="arrow-back" size={20} color={colors.primary.purple} />
                                    <Text style={styles.secondaryButtonText}>Sebelumnya</Text>
                                </Pressable>
                            )}
                            <Pressable
                                style={[styles.primaryButton, (!currentProof || loading) && styles.buttonDisabled]}
                                onPress={handleNext}
                                disabled={!currentProof || loading}
                            >
                                <Text style={styles.primaryButtonText}>
                                    {loading ? 'Mengirim...' : (currentMemberIndex < members.length - 1 ? 'Selanjutnya' : 'Selesai')}
                                </Text>
                                {!loading && <Ionicons name="arrow-forward" size={20} color={colors.primary.purple} />}
                            </Pressable>
                        </View>
                    </View>
                </LinearGradient>
            </View>

            {/* Custom Alert Modal - NO native Alert */}
            <CustomAlertModal
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                onConfirm={hideAlert}
                onCancel={hideAlert}
                type={alertConfig.type}
                confirmText="OK"
                cancelText=""
            />

            {/* Copy Amount Alert */}
            <CustomAlertModal
                visible={showCopyAlert}
                title="Tersalin"
                message="Nominal berhasil disalin"
                onConfirm={() => setShowCopyAlert(false)}
                onCancel={() => setShowCopyAlert(false)}
                type="success"
                confirmText="OK"
                cancelText=""
            />
        </Modal >
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    modalContent: {
        borderRadius: 24,
        width: '100%',
        maxWidth: 480,
        maxHeight: '85%',
        ...shadows.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    closeButton: {
        padding: 4,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.full,
    },
    progressIndicator: {
        padding: spacing.lg,
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    progressText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.white,
        marginBottom: spacing.xs,
        fontWeight: typography.fontWeights.medium as any,
    },
    progressBar: {
        height: 6,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.neutral.white,
        borderRadius: 3,
    },
    scrollContent: {
        padding: spacing.xl,
    },
    memberCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: spacing.lg,
        borderRadius: borderRadius.xl,
        marginBottom: spacing.xl,
    },
    memberAvatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    avatarText: {
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.bold as any,
        fontSize: typography.fontSizes.xl,
    },
    memberInfo: {
        flex: 1,
    },
    memberName: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    memberAmount: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: '#4ADE80', // Light green for visibility on purple
        marginTop: 2,
    },
    uploadSection: {
        marginBottom: spacing.lg,
    },
    label: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: spacing.sm,
    },
    uploadButton: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.2)',
        borderStyle: 'dashed',
        borderRadius: borderRadius.xl,
        padding: spacing.xl * 2,
        alignItems: 'center',
    },
    uploadText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
        marginTop: spacing.sm,
    },
    uploadHint: {
        fontSize: typography.fontSizes.xs,
        color: 'rgba(255,255,255,0.6)',
        marginTop: 4,
    },
    imagePreview: {
        position: 'relative',
        borderRadius: borderRadius.xl,
    },
    proofImage: {
        width: '100%',
        height: 200,
        borderRadius: borderRadius.xl,
    },
    changeImageButton: {
        position: 'absolute',
        bottom: spacing.md,
        right: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.neutral.white,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.lg,
        ...shadows.md,
    },
    changeImageText: {
        color: colors.primary.purple,
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
    },
    infoCard: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.sm,
        alignItems: 'flex-start',
    },
    infoText: {
        flex: 1,
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.white,
        lineHeight: 18,
    },
    footer: {
        padding: spacing.xl,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
    },
    navigationButtons: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    primaryButton: {
        flex: 1,
        backgroundColor: colors.neutral.white,
        height: 52,
        borderRadius: borderRadius.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        ...shadows.md,
    },
    primaryButtonText: {
        color: colors.primary.purple,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    submitButtonText: {
        color: colors.primary.purpleDark,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    secondaryButton: {
        flex: 1,
        backgroundColor: 'transparent',
        height: 52,
        borderRadius: borderRadius.lg,
        borderWidth: 2,
        borderColor: colors.neutral.white,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
    },
    secondaryButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    buttonDisabled: {
        backgroundColor: colors.neutral.gray200,
        opacity: 0.5,
    },
    paymentMethodCard: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    paymentMethodLabel: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.semibold as any,
        color: 'rgba(255,255,255,0.8)',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: spacing.sm,
    },
    paymentMethodInfo: {
        gap: 4,
    },
    providerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.full,
        alignSelf: 'flex-start',
        marginBottom: 6,
    },
    providerText: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
    },
    accountNumberContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        paddingHorizontal: spacing.sm,
        paddingVertical: 6,
        borderRadius: borderRadius.md,
        marginVertical: 4,
    },
    accountNumber: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    accountName: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
    },
    noPaymentMethod: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        padding: spacing.sm,
        backgroundColor: 'rgba(255,160,0,0.2)',
        borderRadius: borderRadius.md,
    },
    noPaymentMethodText: {
        flex: 1,
        fontSize: typography.fontSizes.sm,
        color: '#FFD166',
    },
});
