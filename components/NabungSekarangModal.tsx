import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, Platform, Clipboard } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Group } from '../types';
import { profileService } from '../services/profileService';
import { CustomAlertModal } from './CustomAlertModal';

interface NabungSekarangModalProps {
    visible: boolean;
    onClose: () => void;
    group: Group;
    userId: string;
    onProceed: () => void; // Proceed to SubmitProofModal
}

export const NabungSekarangModal = ({ visible, onClose, group, userId, onProceed }: NabungSekarangModalProps) => {
    const [adminPaymentMethod, setAdminPaymentMethod] = useState<any>(null);
    const [showCopyAlert, setShowCopyAlert] = useState(false);

    useEffect(() => {
        if (visible) {
            loadAdminPaymentMethod();
        }
    }, [visible, group]);

    const loadAdminPaymentMethod = async () => {
        try {
            // Get the admin user ID from group members
            const adminMember = (group as any).group_members?.find((m: any) => m.role === 'admin');
            if (!adminMember) return;

            const adminMethods = await profileService.getPaymentMethods(adminMember.user_id);
            if (adminMethods && adminMethods.length > 0) {
                // Find the payment method that matches the group's saving destination
                const matchingMethod = adminMethods.find(
                    (m: any) => m.account_number === group.saving_destination
                );
                setAdminPaymentMethod(matchingMethod || adminMethods[0]);
            }
        } catch (error) {
            console.error('Error loading admin payment method:', error);
        }
    };

    const handleCopyAccountNumber = () => {
        if (group.saving_destination) {
            Clipboard.setString(group.saving_destination);
            setShowCopyAlert(true);
        }
    };

    // Check if target has been reached (progress >= 100%)
    const isTargetReached = (group as any).progress >= 100;

    if (!visible) return null;

    // Guard state: If target reached, show center modal instead of bottom sheet
    if (isTargetReached) {
        return (
            <Modal
                visible={visible}
                transparent
                animationType="fade"
                onRequestClose={onClose}
            >
                <View style={styles.guardOverlay}>
                    <View style={styles.guardModal}>
                        <View style={styles.guardIconContainer}>
                            <Ionicons name="checkmark-circle" size={64} color={colors.success} />
                        </View>
                        <Text style={styles.guardTitle}>Target Tercapai!</Text>
                        <Text style={styles.guardMessage}>
                            Selamat! Target tabungan grup ini sudah tercapai. Tidak dapat menambah tabungan lagi.
                        </Text>
                        <Pressable style={styles.primaryButton} onPress={onClose}>
                            <Text style={styles.primaryButtonText}>Mengerti</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        );
    }

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />

                <LinearGradient
                    colors={['#F5F3FF', '#FFF1F2']} // More solid light theme background
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.modalContent}
                >
                    <BlurView intensity={20} tint="light" style={StyleSheet.absoluteFill} />

                    <View style={styles.content}>
                        <View style={styles.dragHandle} />

                        <View style={styles.header}>
                            <Text style={[styles.title, { color: colors.neutral.white }]}>Nabung Sekarang</Text>
                            <Pressable onPress={onClose} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color={colors.neutral.white} />
                            </Pressable>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                            {/* Admin Account Card - Strictly per spec Step 3 */}
                            <View style={styles.section}>
                                <Text style={[styles.sectionLabel, { color: 'rgba(255,255,255,0.7)' }]}>Tujuan Transfer (Admin)</Text>
                                <View style={[styles.destinationCard, { backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)', borderWidth: 0.3 }]}>
                                    {/* Provider Name Badge */}
                                    <View style={[styles.providerBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                        <Ionicons name="business" size={16} color={colors.neutral.white} />
                                        <Text style={[styles.providerText, { color: colors.neutral.white }]}>
                                            {adminPaymentMethod?.provider_name || group.saving_destination_provider || 'Bank/E-Wallet'}
                                        </Text>
                                    </View>

                                    {/* Account Number (Copyable) and Account Owner Name */}
                                    <View style={styles.accountDetails}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.accountNumber, { color: colors.neutral.white }]}>{group.saving_destination || '-'}</Text>
                                            <Text style={[styles.accountName, { color: 'rgba(255,255,255,0.8)' }]}>
                                                a.n. {adminPaymentMethod?.account_name || 'Penerima'}
                                            </Text>
                                        </View>
                                        <Pressable style={[styles.copyButton, { backgroundColor: 'rgba(255,255,255,0.2)' }]} onPress={handleCopyAccountNumber}>
                                            <Ionicons name="copy-outline" size={20} color={colors.neutral.white} />
                                        </Pressable>
                                    </View>
                                </View>
                            </View>

                            <View style={[styles.infoCard, { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.1)' }]}>
                                <Ionicons name="information-circle" size={20} color={colors.neutral.white} />
                                <Text style={[styles.infoText, { color: colors.neutral.white }]}>
                                    Lakukan transfer secara manual ke rekening admin di atas, lalu klik "Sudah Bayar" untuk mengunggah bukti transfer.
                                </Text>
                            </View>
                        </ScrollView>

                        {/* Primary Button: Sudah Bayar */}
                        <View style={styles.footer}>
                            <Pressable
                                style={[styles.primaryButton, { backgroundColor: colors.neutral.white }]}
                                onPress={onProceed}
                            >
                                <Text style={[styles.primaryButtonText, { color: colors.primary.purpleDark }]}>Sudah Bayar</Text>
                                <Ionicons name="checkmark" size={20} color={colors.primary.purpleDark} />
                            </Pressable>
                            <Text style={[styles.footerNote, { color: 'rgba(255,255,255,0.6)' }]}>
                                Klik untuk mengunggah bukti transfer Anda.
                            </Text>
                        </View>
                    </View>
                </LinearGradient>
            </View>

            {/* Custom Alert for Copy Confirmation - NO native Alert */}
            <CustomAlertModal
                visible={showCopyAlert}
                title="Tersalin"
                message="Nomor rekening berhasil disalin"
                onConfirm={() => setShowCopyAlert(false)}
                onCancel={() => setShowCopyAlert(false)}
                type="success"
                confirmText="OK"
                cancelText=""
            />
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    contentContainer: {
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        overflow: 'hidden',
        maxHeight: '90%',
    },
    modalContent: {
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        overflow: 'hidden',
        maxHeight: '90%',
    },
    content: {
        paddingTop: spacing.xs,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    },
    dragHandle: {
        width: 40,
        height: 5,
        backgroundColor: 'rgba(255,255,255,0.3)',
        borderRadius: 2.5,
        alignSelf: 'center',
        marginTop: spacing.sm,
        marginBottom: spacing.md,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    closeButton: {
        padding: spacing.xs,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: borderRadius.full,
    },
    scrollContent: {
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing.sm,
    },
    section: {
        marginBottom: spacing.lg,
    },
    sectionLabel: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: spacing.sm,
        fontWeight: typography.fontWeights.semibold as any,
    },
    destinationCard: {
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.neutral.gray100,
        ...shadows.sm,
    },
    providerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        backgroundColor: colors.primary.pinkLight,
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.md,
        alignSelf: 'flex-start',
        marginBottom: spacing.md,
    },
    providerText: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
    },
    accountDetails: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    accountNumber: {
        fontSize: typography.fontSizes['2xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        letterSpacing: 1,
    },
    accountName: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        marginTop: 2,
    },
    copyButton: {
        padding: spacing.sm,
        backgroundColor: colors.neutral.gray50,
        borderRadius: borderRadius.lg,
    },
    infoCard: {
        flexDirection: 'row',
        backgroundColor: colors.primary.pinkLight + '30',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.sm,
        alignItems: 'flex-start',
        marginTop: spacing.md,
    },
    infoText: {
        flex: 1,
        fontSize: typography.fontSizes.xs,
        color: colors.primary.purple,
        lineHeight: 18,
    },
    footer: {
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.md,
        paddingBottom: Platform.OS === 'ios' ? spacing.md : spacing.sm,
    },
    primaryButton: {
        backgroundColor: colors.primary.purple,
        height: 56,
        borderRadius: borderRadius.xl,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        ...shadows.md,
    },
    primaryButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    proceedButtonText: {
        color: colors.primary.purpleDark,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    footerNote: {
        fontSize: 10,
        color: colors.neutral.gray500,
        textAlign: 'center',
        marginTop: spacing.sm,
    },
    // Guard modal styles (target reached)
    guardOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    guardModal: {
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.xl,
        padding: spacing.xl,
        alignItems: 'center',
        maxWidth: 320,
        width: '100%',
        ...shadows.lg,
    },
    guardIconContainer: {
        marginBottom: spacing.md,
    },
    guardTitle: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    guardMessage: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        textAlign: 'center',
        marginBottom: spacing.lg,
        lineHeight: 20,
    },
    guardButton: {
        backgroundColor: colors.primary.purple,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.lg,
        width: '100%',
        alignItems: 'center',
    },
    guardButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
});
