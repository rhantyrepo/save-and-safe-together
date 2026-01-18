import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, Platform } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Group } from '../types';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { formatCurrency } from '../utils/currency';
import { Avatar } from './Avatar';

interface CairkanTabunganModalProps {
    visible: boolean;
    onClose: () => void;
    group: Group;
    verifiedTotal: number;
    members: any[];
    contributions?: any[]; // All group contributions
    adminId?: string; // Current admin's user ID
    onInitiate: () => void; // Opens AdminUploadWithdrawalProofModal
}

export const CairkanTabunganModal = ({
    visible,
    onClose,
    group,
    verifiedTotal,
    members,
    contributions = [],
    adminId,
    onInitiate
}: CairkanTabunganModalProps) => {
    if (!visible) return null;

    const [showWarning, setShowWarning] = useState(false);
    const [showRecipients, setShowRecipients] = useState(true);

    const targetAmount = Number(group.target_amount || 0);
    const distributionType = group.distribution_type?.toLowerCase() || 'equal';

    // Only count approved members for distribution
    const approvedMembers = members.filter((m: any) => m.status === 'approved' || !m.status);

    // Calculate each member's total approved contributions
    const memberContributions = approvedMembers.map((member: any) => {
        const total = contributions
            .filter((c: any) => c.user_id === member.user_id && c.status === 'approved')
            .reduce((sum: number, c: any) => sum + Number(c.amount), 0);
        return { ...member, contributionTotal: total };
    });

    // Strict Guard Rules
    const guardState = verifiedTotal <= 0
        ? 'no_funds'
        : verifiedTotal < targetAmount
            ? 'target_not_reached'
            : 'can_withdraw';

    // Calculate distribution amounts
    const getDistributionAmount = (member: any) => {
        if (distributionType === 'equal') {
            return verifiedTotal / approvedMembers.length;
        }
        // For contribution-based, return their exact contribution amount
        return member.contributionTotal || 0;
    };

    // Guard State: No Funds
    if (guardState === 'no_funds') {
        return (
            <Modal
                visible={visible}
                transparent
                animationType="fade"
                onRequestClose={onClose}
            >
                <View style={styles.centerOverlay}>
                    <Pressable style={styles.backdrop} onPress={onClose} />

                    <View style={styles.guardModal}>
                        <View style={styles.guardIconContainer}>
                            <Ionicons name="wallet-outline" size={48} color={colors.neutral.gray400} />
                        </View>
                        <Text style={styles.guardTitle}>Tabungan belum bisa dicairkan</Text>
                        <Text style={styles.guardMessage}>
                            Dana hanya dapat dicairkan setelah target tercapai dan seluruh kontribusi diverifikasi.
                        </Text>
                        <Pressable style={styles.guardButton} onPress={onClose}>
                            <Text style={styles.guardButtonText}>Tutup</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        );
    }

    // Guard State: Target Not Reached
    if (guardState === 'target_not_reached') {
        const remaining = targetAmount - verifiedTotal;
        return (
            <Modal
                visible={visible}
                transparent
                animationType="fade"
                onRequestClose={onClose}
            >
                <View style={styles.centerOverlay}>
                    <Pressable style={styles.backdrop} onPress={onClose} />

                    <View style={styles.guardModal}>
                        <View style={styles.guardIconContainer}>
                            <Ionicons name="trending-up-outline" size={48} color={colors.warning} />
                        </View>
                        <Text style={styles.guardTitle}>Target belum tercapai</Text>
                        <Text style={styles.guardMessage}>
                            Tabungan belum memenuhi target untuk pencairan.
                        </Text>
                        <View style={styles.remainingCard}>
                            <Text style={styles.remainingLabel}>Kekurangan</Text>
                            <Text style={styles.remainingAmount}>{formatCurrency(remaining)}</Text>
                        </View>
                        <Pressable style={styles.guardButton} onPress={onClose}>
                            <Text style={styles.guardButtonText}>Tutup</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        );
    }

    // Guard State: Can Withdraw (Full Modal)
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
                    colors={gradients.card}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.contentContainer}
                >
                    <View style={styles.content}>
                        <View style={styles.dragHandle} />

                        <View style={styles.header}>
                            <Text style={[styles.title, { color: colors.neutral.white }]}>Cairkan Tabungan</Text>
                            <Pressable onPress={onClose} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color={colors.neutral.white} />
                            </Pressable>
                        </View>

                        {/* Section 1: Summary */}
                        <View style={[styles.section, { paddingHorizontal: spacing.xl }]}>
                            <Text style={[styles.sectionLabel, { color: 'rgba(255,255,255,0.7)' }]}>Ringkasan Dana</Text>
                            <View style={[styles.summaryCard, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                                <View style={styles.summaryRow}>
                                    <Text style={[styles.summaryLabel, { color: 'rgba(255,255,255,0.8)' }]}>Total Terverifikasi</Text>
                                    <Text style={[styles.summaryValue, { color: colors.neutral.white }]}>{formatCurrency(verifiedTotal)}</Text>
                                </View>
                                <View style={styles.summaryRow}>
                                    <Text style={[styles.summaryLabel, { color: 'rgba(255,255,255,0.8)' }]}>Target</Text>
                                    <Text style={[styles.summaryValue, { color: colors.neutral.white }]}>{formatCurrency(targetAmount)}</Text>
                                </View>
                                <View style={[styles.statusBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                    <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                                    <Text style={[styles.statusText, { color: colors.neutral.white }]}>Target 100% Tercapai</Text>
                                </View>
                            </View>
                        </View>

                        <View style={[styles.divider, { backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: spacing.xl }]} />

                        {/* Section 2: Distribution Method */}
                        <View style={[styles.section, { paddingHorizontal: spacing.xl }]}>
                            <Text style={[styles.sectionLabel, { color: 'rgba(255,255,255,0.7)' }]}>Metode Distribusi</Text>
                            <View style={[styles.methodCard, { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.1)' }]}>
                                <Ionicons
                                    name={distributionType === 'equal' ? 'git-compare-outline' : 'calculator-outline'}
                                    size={20}
                                    color={colors.neutral.white}
                                />
                                <Text style={[styles.methodText, { color: colors.neutral.white }]}>
                                    {distributionType === 'equal' ? 'Dibagi Rata (Equal)' : 'Sesuai Kontribusi'}
                                </Text>
                            </View>
                        </View>

                        <View style={[styles.divider, { backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: spacing.xl }]} />

                        {/* Section 3: Recipient List - COLLAPSIBLE */}
                        <View style={[styles.section, { paddingHorizontal: spacing.xl }]}>
                            <Pressable
                                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs }}
                                onPress={() => setShowRecipients(!showRecipients)}
                            >
                                <Text style={[styles.sectionLabel, { color: 'rgba(255,255,255,0.7)' }]}>Daftar Penerima ({approvedMembers.length} Anggota)</Text>
                                <Ionicons
                                    name={showRecipients ? "chevron-up" : "chevron-down"}
                                    size={20}
                                    color="rgba(255,255,255,0.7)"
                                />
                            </Pressable>

                            {showRecipients && (
                                <ScrollView style={styles.recipientList} nestedScrollEnabled>
                                    {memberContributions.map((member) => {
                                        const amount = getDistributionAmount(member);
                                        const profile = (member as any).profiles;
                                        const isCurrentAdmin = member.user_id === adminId;
                                        return (
                                            <View key={member.id} style={[styles.recipientItem, { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.1)' }]}>
                                                <Avatar
                                                    avatarUrl={profile?.avatar_url}
                                                    name={profile?.full_name || 'User'}
                                                    size={40}
                                                />
                                                <View style={styles.recipientInfo}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                        <Text style={[styles.recipientName, { color: colors.neutral.white }]}>{profile?.full_name || 'Anggota'}</Text>
                                                        {isCurrentAdmin && (
                                                            <View style={{ backgroundColor: colors.primary.purple, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                                                                <Text style={{ color: colors.neutral.white, fontSize: 9, fontWeight: '700' }}>ANDA</Text>
                                                            </View>
                                                        )}
                                                    </View>
                                                    <Text style={[styles.recipientDestination, { color: 'rgba(255,255,255,0.6)' }]}>
                                                        Rekening terdaftar
                                                    </Text>
                                                </View>
                                                <View style={styles.recipientAmount}>
                                                    <Text style={[styles.amountLabel, { color: 'rgba(255,255,255,0.5)' }]}>Menerima</Text>
                                                    <Text style={[styles.amountValue, { color: colors.success }]}>{formatCurrency(amount)}</Text>
                                                </View>
                                            </View>
                                        );
                                    })}
                                </ScrollView>
                            )}
                        </View>

                        {/* Collapsible Warning */}
                        <View style={{ paddingHorizontal: spacing.xl, marginTop: spacing.md }}>
                            <Pressable
                                style={styles.infoButton}
                                onPress={() => setShowWarning(!showWarning)}
                            >
                                <Ionicons name="information-circle" size={20} color="#FFD166" />
                                <Text style={styles.infoButtonText}>
                                    Informasi Penting
                                </Text>
                                <Ionicons
                                    name={showWarning ? "chevron-up" : "chevron-down"}
                                    size={20}
                                    color="rgba(255,255,255,0.7)"
                                />
                            </Pressable>

                            {showWarning && (
                                <View style={[styles.warningCard, { marginTop: spacing.sm, marginLeft: 0, marginRight: 0 }]}>
                                    <Ionicons name="warning" size={20} color="#FFD166" />
                                    <Text style={styles.warningText}>
                                        Anda wajib mentransfer dana ke masing-masing anggota sesuai nominal di atas secara manual. Upload bukti transfer untuk setiap anggota.
                                    </Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.footer}>
                            <Pressable style={[styles.primaryButton, { backgroundColor: colors.neutral.white }]} onPress={onInitiate}>
                                <Text style={[styles.primaryButtonText, { color: colors.primary.purpleDark }]}>Mulai Pencairan</Text>
                                <Ionicons name="arrow-forward" size={20} color={colors.primary.purpleDark} />
                            </Pressable>
                            <Text style={[styles.footerNote, { color: 'rgba(255,255,255,0.6)' }]}>
                                Anggota akan diminta mengonfirmasi penerimaan dana.
                            </Text>
                        </View>
                    </View>
                </LinearGradient>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    // Bottom sheet styles
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    contentContainer: {
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        overflow: 'hidden',
        maxHeight: '90%',
    },
    content: {
        paddingTop: spacing.xs,
    },
    dragHandle: {
        width: 40,
        height: 5,
        backgroundColor: colors.neutral.gray300,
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
        paddingBottom: 100, // Space for footer button
    },
    section: {
        marginBottom: spacing.xs,
    },
    sectionLabel: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: spacing.xs,
        fontWeight: typography.fontWeights.semibold as any,
    },
    summaryCard: {
        borderRadius: borderRadius.xl,
        padding: spacing.md,
        ...shadows.md,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.sm,
    },
    summaryLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: typography.fontSizes.sm,
    },
    summaryValue: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: spacing.md,
        paddingVertical: 6,
        borderRadius: borderRadius.full,
        alignSelf: 'flex-start',
        marginTop: spacing.xs,
    },
    statusText: {
        color: colors.neutral.white,
        fontSize: 11,
        fontWeight: typography.fontWeights.bold as any,
    },
    divider: {
        height: 1,
        backgroundColor: colors.neutral.gray100,
        marginVertical: spacing.xs,
    },
    methodCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: colors.neutral.white,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.neutral.gray100,
    },
    methodText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray800,
        fontWeight: typography.fontWeights.medium as any,
    },
    recipientList: {
        marginTop: spacing.sm,
        maxHeight: 200,
    },
    recipientItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.neutral.white,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.neutral.gray100,
    },
    recipientAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    avatarText: {
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.bold as any,
        fontSize: typography.fontSizes.base,
    },
    recipientInfo: {
        flex: 1,
    },
    recipientName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    recipientDestination: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginTop: 2,
    },
    recipientAmount: {
        alignItems: 'flex-end',
    },
    amountLabel: {
        fontSize: 9,
        color: colors.neutral.gray400,
        textTransform: 'uppercase',
    },
    amountValue: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.success,
    },
    warningCard: {
        flexDirection: 'row',
        backgroundColor: '#FFFBEB',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.sm,
        alignItems: 'flex-start',
        borderWidth: 1,
        borderColor: '#FEF3C7',
        marginTop: spacing.md,
    },
    warningText: {
        flex: 1,
        fontSize: 11,
        color: '#92400E',
        lineHeight: 16,
    },
    infoButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: 'rgba(255,251,235,0.2)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
    },
    infoButtonText: {
        flex: 1,
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: 'rgba(255,255,255,0.9)',
    },
    footer: {
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.md,
        paddingBottom: Platform.OS === 'ios' ? 34 : spacing.lg,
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
    footerNote: {
        fontSize: 10,
        color: colors.neutral.gray500,
        textAlign: 'center',
        marginTop: spacing.sm,
    },

    // Guard modal styles (center modal)
    centerOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    guardModal: {
        backgroundColor: colors.neutral.white,
        borderRadius: 24,
        width: '100%',
        maxWidth: 360,
        padding: spacing.xl,
        ...shadows.lg,
        alignItems: 'center',
    },
    guardIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.neutral.gray50,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.lg,
    },
    guardTitle: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    guardMessage: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: spacing.lg,
    },
    remainingCard: {
        backgroundColor: colors.neutral.gray50,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        width: '100%',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    remainingLabel: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginBottom: 4,
    },
    remainingAmount: {
        fontSize: typography.fontSizes['2xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.warning,
    },
    guardButton: {
        backgroundColor: colors.primary.purple,
        height: 48,
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.xl,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
    },
    guardButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
});
