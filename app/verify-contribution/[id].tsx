import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Image, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Header } from '../../components/Header';
import { colors, spacing, typography, borderRadius, shadows } from '../../constants/theme';
import { formatCurrency } from '../../utils/currency';
import { useApp } from '../../context/AppContext';
import { useAlert } from '../../components/CustomAlert';

export default function VerifyContributionPage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { transactions, groups, approveContribution, rejectContribution } = useApp();
    const { showAlert } = useAlert();

    const [showRejectInput, setShowRejectInput] = useState(false);
    const [rejectionNote, setRejectionNote] = useState('');

    const transaction = transactions.find(t => t.id === id);
    const group = transaction ? groups.find(g => g.id === transaction.groupId) : null;

    if (!transaction || !group) {
        return (
            <View style={styles.container}>
                <Header title="Verifikasi Kontribusi" showBack />
                <View style={styles.centerContent}>
                    <Text>Transaksi tidak ditemukan</Text>
                </View>
            </View>
        );
    }

    // Check if already processed
    if (transaction.status !== 'pending') {
        return (
            <View style={styles.container}>
                <Header title="Verifikasi Kontribusi" showBack />
                <View style={styles.centerContent}>
                    <View style={styles.statusBadge}>
                        <Ionicons
                            name={transaction.status === 'verified' ? 'checkmark-circle' : 'close-circle'}
                            size={48}
                            color={transaction.status === 'verified' ? colors.success : colors.error}
                        />
                    </View>
                    <Text style={styles.statusText}>
                        {transaction.status === 'verified' ? 'Kontribusi Telah Diverifikasi' : 'Kontribusi Ditolak'}
                    </Text>
                    {transaction.rejectionNote && (
                        <Text style={styles.rejectionNoteDisplay}>Alasan: {transaction.rejectionNote}</Text>
                    )}
                </View>
            </View>
        );
    }

    const handleApprove = () => {
        showAlert({
            title: 'Konfirmasi Verifikasi',
            message: `Verifikasi kontribusi ${formatCurrency(transaction.amount)} dari ${transaction.userName}?`,
            icon: 'info',
            buttons: [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Konfirmasi',
                    onPress: () => {
                        approveContribution(transaction.id);
                        showAlert({
                            title: 'Berhasil',
                            message: 'Kontribusi telah diverifikasi. Saldo grup telah diperbarui.',
                            icon: 'success',
                            buttons: [{ text: 'OK', onPress: () => router.back() }]
                        });
                    }
                }
            ]
        });
    };

    const handleReject = () => {
        if (!rejectionNote.trim()) {
            showAlert({
                title: 'Alasan Diperlukan',
                message: 'Mohon berikan alasan penolakan.',
                icon: 'warning',
            });
            return;
        }

        showAlert({
            title: 'Konfirmasi Penolakan',
            message: `Tolak kontribusi dari ${transaction.userName}?`,
            icon: 'warning',
            buttons: [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Tolak',
                    style: 'destructive',
                    onPress: () => {
                        rejectContribution(transaction.id, rejectionNote);
                        showAlert({
                            title: 'Ditolak',
                            message: 'Kontribusi telah ditolak. Member akan menerima notifikasi.',
                            icon: 'info',
                            buttons: [{ text: 'OK', onPress: () => router.back() }]
                        });
                    }
                }
            ]
        });
    };

    return (
        <View style={styles.container}>
            <Header title="Verifikasi Kontribusi" showBack />

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
                {/* Member Info */}
                <View style={styles.memberCard}>
                    <Image source={{ uri: transaction.userAvatar }} style={styles.avatar} />
                    <View style={styles.memberInfo}>
                        <Text style={styles.memberName}>{transaction.userName}</Text>
                        <Text style={styles.groupName}>{transaction.groupName}</Text>
                    </View>
                    <View style={styles.pendingBadge}>
                        <Ionicons name="time" size={14} color={colors.primary.gold} />
                        <Text style={styles.pendingText}>Menunggu</Text>
                    </View>
                </View>

                {/* Amount */}
                <View style={styles.amountCard}>
                    <Text style={styles.amountLabel}>Nominal Kontribusi</Text>
                    <Text style={styles.amountValue}>{formatCurrency(transaction.amount)}</Text>
                    {transaction.paymentMethod && (
                        <Text style={styles.paymentMethod}>via {transaction.paymentMethod}</Text>
                    )}
                    <Text style={styles.timestamp}>
                        {new Date(transaction.timestamp).toLocaleString('id-ID')}
                    </Text>
                </View>

                {/* Proof Image */}
                <Text style={styles.sectionTitle}>Bukti Transfer</Text>
                {transaction.proofImage ? (
                    <View style={styles.proofContainer}>
                        <Image source={{ uri: transaction.proofImage }} style={styles.proofImage} />
                    </View>
                ) : (
                    <View style={styles.noProof}>
                        <Ionicons name="image-outline" size={48} color={colors.neutral.gray400} />
                        <Text style={styles.noProofText}>Tidak ada bukti transfer</Text>
                    </View>
                )}

                {/* Rejection Input */}
                {showRejectInput && (
                    <View style={styles.rejectInputContainer}>
                        <Text style={styles.sectionTitle}>Alasan Penolakan</Text>
                        <TextInput
                            style={styles.rejectInput}
                            placeholder="Contoh: Bukti tidak valid, nominal tidak sesuai..."
                            value={rejectionNote}
                            onChangeText={setRejectionNote}
                            multiline
                            numberOfLines={3}
                        />
                    </View>
                )}

                {/* Action Buttons */}
                <View style={styles.actions}>
                    {!showRejectInput ? (
                        <>
                            <Pressable style={styles.approveButton} onPress={handleApprove}>
                                <Ionicons name="checkmark" size={20} color={colors.neutral.white} />
                                <Text style={styles.approveButtonText}>Konfirmasi</Text>
                            </Pressable>
                            <Pressable style={styles.rejectButton} onPress={() => setShowRejectInput(true)}>
                                <Ionicons name="close" size={20} color={colors.error} />
                                <Text style={styles.rejectButtonText}>Tolak</Text>
                            </Pressable>
                        </>
                    ) : (
                        <>
                            <Pressable style={styles.cancelButton} onPress={() => setShowRejectInput(false)}>
                                <Text style={styles.cancelButtonText}>Batal</Text>
                            </Pressable>
                            <Pressable style={styles.confirmRejectButton} onPress={handleReject}>
                                <Text style={styles.confirmRejectButtonText}>Kirim Penolakan</Text>
                            </Pressable>
                        </>
                    )}
                </View>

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
    statusBadge: {
        marginBottom: spacing.md,
    },
    statusText: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        textAlign: 'center',
    },
    rejectionNoteDisplay: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        marginTop: spacing.sm,
        textAlign: 'center',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: spacing.md,
    },
    memberCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.md,
        ...shadows.sm,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.neutral.gray300,
    },
    memberInfo: {
        flex: 1,
        marginLeft: spacing.md,
    },
    memberName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    groupName: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
    },
    pendingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.lg,
        gap: 4,
    },
    pendingText: {
        fontSize: typography.fontSizes.xs,
        color: colors.primary.gold,
        fontWeight: typography.fontWeights.medium as any,
    },
    amountCard: {
        backgroundColor: colors.primary.purple,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        alignItems: 'center',
    },
    amountLabel: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: spacing.xs,
    },
    amountValue: {
        fontSize: typography.fontSizes['3xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    paymentMethod: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.7)',
        marginTop: spacing.xs,
    },
    timestamp: {
        fontSize: typography.fontSizes.xs,
        color: 'rgba(255,255,255,0.6)',
        marginTop: spacing.sm,
    },
    sectionTitle: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.sm,
    },
    proofContainer: {
        marginBottom: spacing.lg,
    },
    proofImage: {
        width: '100%',
        height: 300,
        borderRadius: borderRadius.lg,
        resizeMode: 'contain',
        backgroundColor: colors.neutral.gray200,
    },
    noProof: {
        alignItems: 'center',
        padding: spacing.xl,
        backgroundColor: colors.neutral.gray100,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.lg,
    },
    noProofText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        marginTop: spacing.sm,
    },
    rejectInputContainer: {
        marginBottom: spacing.lg,
    },
    rejectInput: {
        backgroundColor: colors.neutral.white,
        borderWidth: 1,
        borderColor: colors.error,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
        height: 100,
        textAlignVertical: 'top',
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.md,
    },
    approveButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.success,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.xs,
    },
    approveButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
    },
    rejectButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.neutral.white,
        borderWidth: 1,
        borderColor: colors.error,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.xs,
    },
    rejectButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.error,
    },
    cancelButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.neutral.gray200,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
    },
    cancelButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.gray700,
    },
    confirmRejectButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.error,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
    },
    confirmRejectButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
    },
});
