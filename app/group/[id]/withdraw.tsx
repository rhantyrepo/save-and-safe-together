import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Header } from '../../../components/Header';
import { colors, spacing, typography, borderRadius, shadows } from '../../../constants/theme';
import { formatCurrency, formatCurrencyCompact } from '../../../utils/currency';
import { useApp } from '../../../context/AppContext';
import { useAlert } from '../../../components/CustomAlert';

export default function WithdrawPage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { groups, uploadDistributionProof, completeGroupWithdrawal, checkGroupCompletion } = useApp();
    const { showAlert } = useAlert();

    const group = groups.find(g => g.id === id);

    if (!group) {
        return (
            <View style={styles.container}>
                <Header title="Pencairan" showBack />
                <View style={styles.centerContent}>
                    <Text>Grup tidak ditemukan</Text>
                </View>
            </View>
        );
    }

    // Calculate distribution based on group type
    const totalAmount = group.currentAmount;
    const memberCount = group.members.length;

    const calculateShare = (member: typeof group.members[0]) => {
        if (group.distributionType === 'by_contribution') {
            return member.contributionAmount;
        }
        return Math.floor(totalAmount / memberCount);
    };

    const handleUploadProof = (memberId: string, memberName: string) => {
        // Mock image selection
        const mockProof = 'https://picsum.photos/300/400?random=' + Date.now();
        const member = group.members.find(m => m.user.id === memberId);
        const amount = calculateShare(member!);

        showAlert({
            title: 'Konfirmasi Upload',
            message: `Upload bukti transfer ${formatCurrency(amount)} ke ${memberName}?`,
            icon: 'info',
            buttons: [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Upload',
                    onPress: () => {
                        uploadDistributionProof(group.id, memberId, mockProof, amount);
                        showAlert({
                            title: 'Berhasil',
                            message: `Bukti transfer ke ${memberName} telah dikirim. Member akan menerima notifikasi.`,
                            icon: 'success',
                        });
                    }
                }
            ]
        });
    };

    const handleCopyAccount = (accountNumber: string) => {
        showAlert({
            title: 'Disalin',
            message: `Nomor ${accountNumber} disalin ke clipboard.`,
            icon: 'success',
        });
    };

    // Check if all members have received and approved
    const allApproved = group.members.every(m => m.distributionStatus === 'approved');
    const allSent = group.members.every(m =>
        m.distributionStatus === 'sent' ||
        m.distributionStatus === 'approved' ||
        m.distributionStatus === 'disputed'
    );

    const handleComplete = () => {
        if (!allApproved) {
            showAlert({
                title: 'Belum Selesai',
                message: 'Semua anggota harus mengkonfirmasi penerimaan dana terlebih dahulu.',
                icon: 'warning',
            });
            return;
        }

        showAlert({
            title: 'Selesaikan Grup',
            message: 'Semua anggota telah menerima dana. Selesaikan grup ini?',
            icon: 'info',
            buttons: [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Selesai',
                    onPress: () => {
                        completeGroupWithdrawal(group.id);
                        showAlert({
                            title: 'Selamat',
                            message: 'Grup telah selesai. Semua anggota akan menerima notifikasi.',
                            icon: 'success',
                            buttons: [{ text: 'OK', onPress: () => router.replace('/dashboard') }]
                        });
                    }
                }
            ]
        });
    };

    const getStatusBadge = (status?: string) => {
        switch (status) {
            case 'sent':
                return { text: 'Menunggu Konfirmasi', color: colors.primary.gold, bg: 'rgba(245, 158, 11, 0.1)' };
            case 'approved':
                return { text: 'Diterima', color: colors.success, bg: 'rgba(16, 185, 129, 0.1)' };
            case 'disputed':
                return { text: 'Dilaporkan', color: colors.error, bg: 'rgba(239, 68, 68, 0.1)' };
            default:
                return { text: 'Belum Dikirim', color: colors.neutral.gray500, bg: colors.neutral.gray100 };
        }
    };

    return (
        <View style={styles.container}>
            <Header title="Distribusi Dana" showBack />

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
                {/* Summary Card */}
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Total Dana Distribusi</Text>
                    <Text style={styles.summaryAmount}>{formatCurrency(totalAmount)}</Text>
                    <View style={styles.distributionTypeTag}>
                        <Text style={styles.distributionTypeText}>
                            {group.distributionType === 'equal' ? 'Dibagi Rata' : 'Sesuai Kontribusi'}
                        </Text>
                    </View>
                </View>

                {/* Instructions */}
                <View style={styles.instructionCard}>
                    <Ionicons name="information-circle" size={20} color={colors.primary.purple} />
                    <Text style={styles.instructionText}>
                        Transfer dana ke masing-masing anggota, lalu upload bukti transfer. Anggota harus mengkonfirmasi penerimaan.
                    </Text>
                </View>

                {/* Members List */}
                <Text style={styles.sectionTitle}>Daftar Anggota ({memberCount})</Text>

                {group.members.map((member) => {
                    const share = calculateShare(member);
                    const status = getStatusBadge(member.distributionStatus);
                    const canUpload = !member.distributionStatus || member.distributionStatus === 'pending';

                    return (
                        <View key={member.user.id} style={styles.memberCard}>
                            <View style={styles.memberHeader}>
                                <Image
                                    source={{ uri: member.user.avatar }}
                                    style={styles.avatar}
                                />
                                <View style={styles.memberInfo}>
                                    <Text style={styles.memberName}>{member.user.name}</Text>
                                    <Text style={styles.memberContribution}>
                                        Kontribusi: {formatCurrencyCompact(member.contributionAmount)}
                                    </Text>
                                </View>
                                <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                                    <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
                                </View>
                            </View>

                            {/* Payment Method */}
                            {member.user.paymentMethod && (
                                <View style={styles.paymentInfo}>
                                    <View style={styles.paymentRow}>
                                        <Ionicons
                                            name={member.user.paymentMethod.type === 'bank' ? 'business' : 'wallet'}
                                            size={18}
                                            color={colors.neutral.gray600}
                                        />
                                        <Text style={styles.paymentProvider}>
                                            {member.user.paymentMethod.provider}
                                        </Text>
                                    </View>
                                    <View style={styles.accountRow}>
                                        <Text style={styles.accountNumber}>
                                            {member.user.paymentMethod.accountNumber}
                                        </Text>
                                        <Pressable
                                            style={styles.copyButton}
                                            onPress={() => handleCopyAccount(member.user.paymentMethod!.accountNumber)}
                                        >
                                            <Ionicons name="copy-outline" size={16} color={colors.primary.purple} />
                                        </Pressable>
                                    </View>
                                    <Text style={styles.accountName}>
                                        a.n. {member.user.paymentMethod.accountName}
                                    </Text>
                                </View>
                            )}

                            {/* Transfer Amount & Action */}
                            <View style={styles.memberFooter}>
                                <View>
                                    <Text style={styles.shareLabel}>Bagian:</Text>
                                    <Text style={styles.shareAmount}>{formatCurrency(share)}</Text>
                                </View>
                                {canUpload ? (
                                    <Pressable
                                        style={styles.uploadButton}
                                        onPress={() => handleUploadProof(member.user.id, member.user.name)}
                                    >
                                        <Ionicons name="cloud-upload" size={16} color={colors.neutral.white} />
                                        <Text style={styles.uploadButtonText}>Upload Bukti</Text>
                                    </Pressable>
                                ) : (
                                    <View style={styles.sentIndicator}>
                                        <Ionicons
                                            name={member.distributionStatus === 'approved' ? 'checkmark-done' : 'time'}
                                            size={20}
                                            color={member.distributionStatus === 'approved' ? colors.success : colors.primary.gold}
                                        />
                                    </View>
                                )}
                            </View>

                            {/* Show proof if uploaded */}
                            {member.distributionProof && (
                                <View style={styles.proofPreview}>
                                    <Text style={styles.proofLabel}>Bukti Transfer:</Text>
                                    <Image source={{ uri: member.distributionProof }} style={styles.proofImage} />
                                </View>
                            )}
                        </View>
                    );
                })}

                {/* Complete Button */}
                {allSent && (
                    <Pressable
                        style={[styles.completeButton, !allApproved && styles.completeButtonDisabled]}
                        onPress={handleComplete}
                    >
                        <Ionicons name="flag" size={20} color={colors.neutral.white} />
                        <Text style={styles.completeButtonText}>
                            {allApproved ? 'Selesaikan Grup' : 'Menunggu Konfirmasi Anggota'}
                        </Text>
                    </Pressable>
                )}

                {!allSent && (
                    <Text style={styles.helperText}>
                        Upload bukti transfer ke semua anggota terlebih dahulu.
                    </Text>
                )}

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
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: spacing.md,
    },
    summaryCard: {
        backgroundColor: colors.primary.purple,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginBottom: spacing.md,
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: spacing.xs,
    },
    summaryAmount: {
        fontSize: typography.fontSizes['3xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    distributionTypeTag: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.lg,
        marginTop: spacing.sm,
    },
    distributionTypeText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.white,
    },
    instructionCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: colors.primary.pinkLight,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.lg,
        gap: spacing.sm,
    },
    instructionText: {
        flex: 1,
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray700,
        lineHeight: 20,
    },
    sectionTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.md,
    },
    memberCard: {
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.md,
        ...shadows.sm,
    },
    memberHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.neutral.gray300,
    },
    memberInfo: {
        flex: 1,
        marginLeft: spacing.sm,
    },
    memberName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    memberContribution: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
    },
    statusBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.md,
    },
    statusText: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.medium as any,
    },
    paymentInfo: {
        backgroundColor: colors.neutral.gray50,
        borderRadius: borderRadius.md,
        padding: spacing.sm,
        marginBottom: spacing.sm,
    },
    paymentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginBottom: 4,
    },
    paymentProvider: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.gray700,
    },
    accountRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    accountNumber: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
        letterSpacing: 1,
    },
    copyButton: {
        padding: spacing.xs,
    },
    accountName: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginTop: 2,
    },
    memberFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.neutral.gray200,
    },
    shareLabel: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
    },
    shareAmount: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
    },
    uploadButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primary.purple,
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.xs,
    },
    uploadButtonText: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.white,
    },
    sentIndicator: {
        padding: spacing.sm,
    },
    proofPreview: {
        marginTop: spacing.sm,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.neutral.gray200,
    },
    proofLabel: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginBottom: spacing.xs,
    },
    proofImage: {
        width: '100%',
        height: 120,
        borderRadius: borderRadius.md,
        resizeMode: 'cover',
    },
    completeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.success,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        marginTop: spacing.md,
        gap: spacing.sm,
    },
    completeButtonDisabled: {
        backgroundColor: colors.primary.gold,
    },
    completeButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
    },
    helperText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        textAlign: 'center',
        marginTop: spacing.md,
    },
});
