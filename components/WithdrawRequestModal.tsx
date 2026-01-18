import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, Platform } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Group, GroupMember } from '../types';
import { formatCurrency } from '../utils/currency';
import { Avatar } from './Avatar';

interface WithdrawRequestModalProps {
    visible: boolean;
    onClose: () => void;
    group: Group;
    onInitiate: () => void;
}

export const WithdrawRequestModal = ({ visible, onClose, group, onInitiate }: WithdrawRequestModalProps) => {
    if (!visible) return null;

    const targetAmount = Number(group.target_amount || 0);
    const members = group.members || [];
    const amountPerMember = group.distribution_type === 'Equal'
        ? targetAmount / members.length
        : 0; // In a real app, this would be calculated based on member contributions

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
                    colors={['rgba(255, 182, 217, 0.9)', 'rgba(192, 132, 252, 0.85)', 'rgba(255, 182, 217, 0.9)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.contentContainer}
                >
                    <View style={styles.content}>
                        <View style={styles.dragHandle} />

                        <View style={styles.header}>
                            <View>
                                <Text style={styles.title}>Cairkan Tabungan</Text>
                                <Text style={styles.subtitle}>Distribusi dana ke seluruh anggota</Text>
                            </View>
                            <Pressable onPress={onClose} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color={colors.neutral.white} />
                            </Pressable>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                            <View style={styles.summaryCard}>
                                <Text style={styles.summaryLabel}>Total Dana Terkumpul</Text>
                                <Text style={styles.summaryAmount}>{formatCurrency(targetAmount)}</Text>
                                <View style={styles.statusBadge}>
                                    <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                                    <Text style={styles.statusText}>Target 100% Tercapai</Text>
                                </View>
                            </View>

                            <View style={styles.distributionInfo}>
                                <Text style={styles.sectionLabel}>Metode Distribusi</Text>
                                <View style={styles.infoRow}>
                                    <Ionicons name="git-compare-outline" size={20} color={colors.neutral.white} />
                                    <Text style={styles.infoText}>
                                        {group.distribution_type === 'Equal' ? 'Dibagi Rata (Equal)' : 'Sesuai Kontribusi'}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.membersSection}>
                                <Text style={styles.sectionLabel}>Daftar Penerima</Text>
                                {members.map((member, index) => (
                                    <View key={(member as any).id || index} style={styles.memberItem}>
                                        <Avatar
                                            avatarUrl={(member as any).profiles?.avatar_url}
                                            name={(member as any).profiles?.full_name || 'Anggota'}
                                            size={40}
                                        />
                                        <View style={styles.memberInfo}>
                                            <Text style={styles.memberName}>{(member as any).profiles?.full_name || 'Anggota'}</Text>
                                            <Text style={styles.memberRole}>{(member as any).role === 'admin' ? 'Admin' : 'Anggota'}</Text>
                                        </View>
                                        <View style={styles.amountInfo}>
                                            <Text style={styles.receiveLabel}>Menerima</Text>
                                            <Text style={styles.receiveAmount}>
                                                {formatCurrency(amountPerMember)}
                                            </Text>
                                        </View>
                                    </View>
                                ))}
                            </View>

                            <View style={styles.warningCard}>
                                <Ionicons name="warning" size={20} color="#B45309" />
                                <Text style={styles.warningText}>
                                    Anda wajib mentransfer dana ke masing-masing anggota sesuai nominal di atas secara manual.
                                </Text>
                            </View>
                        </ScrollView>

                        <View style={styles.footer}>
                            <Pressable style={styles.primaryButton} onPress={onInitiate}>
                                <Text style={styles.primaryButtonText}>Mulai Pencairan</Text>
                                <Ionicons name="arrow-forward" size={20} color={colors.primary.purple} />
                            </Pressable>
                            <Text style={styles.footerNote}>
                                Anggota akan mendapatkan notifikasi untuk mengonfirmasi penerimaan dana.
                            </Text>
                        </View>
                    </View>
                </LinearGradient>
            </View>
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
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    contentContainer: {
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        overflow: 'hidden',
    },
    content: {
        paddingTop: spacing.xs,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
        maxHeight: '90%',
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
        alignItems: 'flex-start',
        paddingHorizontal: spacing.xl,
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    subtitle: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.7)',
        marginTop: 2,
    },
    closeButton: {
        padding: spacing.xs,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.full,
    },
    scrollContent: {
        paddingHorizontal: spacing.xl,
    },
    summaryCard: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        alignItems: 'center',
        marginBottom: spacing.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    summaryLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.semibold as any,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    summaryAmount: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes['3xl'],
        fontWeight: typography.fontWeights.bold as any,
        marginVertical: spacing.xs,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: spacing.md,
        paddingVertical: 4,
        borderRadius: borderRadius.full,
    },
    statusText: {
        color: colors.neutral.white,
        fontSize: 10,
        fontWeight: typography.fontWeights.bold as any,
    },
    distributionInfo: {
        marginBottom: spacing.lg,
    },
    sectionLabel: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.bold as any,
        color: 'rgba(255,255,255,0.7)',
        textTransform: 'uppercase',
        marginBottom: spacing.sm,
        letterSpacing: 0.5,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    infoText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.medium as any,
    },
    membersSection: {
        marginBottom: spacing.xl,
    },
    memberItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    memberAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    avatarText: {
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.bold as any,
    },
    memberInfo: {
        flex: 1,
    },
    memberName: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    memberRole: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.6)',
    },
    amountInfo: {
        alignItems: 'flex-end',
    },
    receiveLabel: {
        fontSize: 9,
        color: 'rgba(255,255,255,0.6)',
        textTransform: 'uppercase',
    },
    receiveAmount: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: '#4ADE80',
    },
    warningCard: {
        flexDirection: 'row',
        backgroundColor: 'rgba(254, 243, 199, 0.9)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.sm,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FEF3C7',
    },
    warningText: {
        flex: 1,
        fontSize: 11,
        color: '#92400E',
        lineHeight: 16,
    },
    footer: {
        paddingHorizontal: spacing.xl,
        marginTop: spacing.md,
    },
    primaryButton: {
        backgroundColor: colors.neutral.white,
        height: 56,
        borderRadius: borderRadius.xl,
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
    footerNote: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.6)',
        textAlign: 'center',
        marginTop: spacing.sm,
    },
});
