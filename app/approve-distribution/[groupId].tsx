import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Image, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Header } from '../../components/Header';
import { colors, spacing, typography, borderRadius, shadows } from '../../constants/theme';
import { formatCurrency } from '../../utils/currency';
import { useApp } from '../../context/AppContext';
import { useAlert } from '../../components/CustomAlert';

export default function ApproveDistributionPage() {
    const { groupId } = useLocalSearchParams();
    const router = useRouter();
    const { groups, user, approveDistribution, disputeDistribution, checkGroupCompletion } = useApp();
    const { showAlert } = useAlert();

    const [showDisputeInput, setShowDisputeInput] = useState(false);
    const [disputeReason, setDisputeReason] = useState('');

    const group = groups.find(g => g.id === groupId);
    const myMember = group?.members.find(m => m.user.id === user.id);

    if (!group || !myMember) {
        return (
            <View style={styles.container}>
                <Header title="Konfirmasi Penerimaan" showBack />
                <View style={styles.centerContent}>
                    <Text>Data tidak ditemukan</Text>
                </View>
            </View>
        );
    }

    // Check if already processed
    if (myMember.distributionStatus === 'approved') {
        return (
            <View style={styles.container}>
                <Header title="Konfirmasi Penerimaan" showBack />
                <View style={styles.centerContent}>
                    <View style={styles.statusIcon}>
                        <Ionicons name="checkmark-circle" size={64} color={colors.success} />
                    </View>
                    <Text style={styles.statusTitle}>Dana Sudah Dikonfirmasi</Text>
                    <Text style={styles.statusMessage}>Terima kasih telah mengonfirmasi penerimaan dana.</Text>
                </View>
            </View>
        );
    }

    if (myMember.distributionStatus === 'disputed') {
        return (
            <View style={styles.container}>
                <Header title="Konfirmasi Penerimaan" showBack />
                <View style={styles.centerContent}>
                    <View style={styles.statusIcon}>
                        <Ionicons name="warning" size={64} color={colors.error} />
                    </View>
                    <Text style={styles.statusTitle}>Masalah Dilaporkan</Text>
                    <Text style={styles.statusMessage}>Alasan: {myMember.disputeReason}</Text>
                    <Text style={styles.statusSubMessage}>Admin akan segera menghubungi Anda.</Text>
                </View>
            </View>
        );
    }

    if (myMember.distributionStatus !== 'sent') {
        return (
            <View style={styles.container}>
                <Header title="Konfirmasi Penerimaan" showBack />
                <View style={styles.centerContent}>
                    <Ionicons name="hourglass" size={64} color={colors.neutral.gray400} />
                    <Text style={styles.statusTitle}>Menunggu Transfer</Text>
                    <Text style={styles.statusMessage}>Admin belum mengirimkan dana ke rekening Anda.</Text>
                </View>
            </View>
        );
    }

    const handleApprove = () => {
        showAlert({
            title: 'Konfirmasi Penerimaan',
            message: `Apakah Anda sudah menerima dana sebesar ${formatCurrency(myMember.distributionAmount || 0)}?`,
            icon: 'info',
            buttons: [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Dana Diterima',
                    onPress: () => {
                        approveDistribution(group.id);

                        // Check if group is complete
                        const isComplete = checkGroupCompletion(group.id);

                        showAlert({
                            title: 'Berhasil',
                            message: isComplete
                                ? 'Semua anggota telah menerima dana. Grup telah selesai.'
                                : 'Penerimaan dana telah dikonfirmasi.',
                            icon: 'success',
                            buttons: [{ text: 'OK', onPress: () => router.replace('/dashboard') }]
                        });
                    }
                }
            ]
        });
    };

    const handleDispute = () => {
        if (!disputeReason.trim()) {
            showAlert({
                title: 'Alasan Diperlukan',
                message: 'Mohon berikan alasan pelaporan masalah.',
                icon: 'warning',
            });
            return;
        }

        showAlert({
            title: 'Laporkan Masalah',
            message: 'Apakah Anda yakin ingin melaporkan masalah terkait transfer ini?',
            icon: 'warning',
            buttons: [
                { text: 'Batal', style: 'cancel' },
                {
                    text: 'Laporkan',
                    style: 'destructive',
                    onPress: () => {
                        disputeDistribution(group.id, disputeReason);
                        showAlert({
                            title: 'Masalah Dilaporkan',
                            message: 'Admin akan menerima notifikasi dan segera menghubungi Anda.',
                            icon: 'info',
                            buttons: [{ text: 'OK', onPress: () => router.back() }]
                        });
                    }
                }
            ]
        });
    };

    // Find admin who made the transfer
    const admin = group.members.find(m => m.user.id !== user.id);

    return (
        <View style={styles.container}>
            <Header title="Konfirmasi Penerimaan" showBack />

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
                {/* Amount Card */}
                <View style={styles.amountCard}>
                    <Text style={styles.amountLabel}>Jumlah Dana Diterima</Text>
                    <Text style={styles.amountValue}>{formatCurrency(myMember.distributionAmount || 0)}</Text>
                    <Text style={styles.groupName}>{group.name}</Text>
                </View>

                {/* Admin Info */}
                <View style={styles.infoCard}>
                    <Text style={styles.sectionTitle}>Dikirim Oleh</Text>
                    <View style={styles.adminRow}>
                        <Image source={{ uri: admin?.user.avatar }} style={styles.avatar} />
                        <View>
                            <Text style={styles.adminName}>{admin?.user.name} (Admin)</Text>
                        </View>
                    </View>
                </View>

                {/* Proof Image */}
                {myMember.distributionProof && (
                    <View style={styles.proofSection}>
                        <Text style={styles.sectionTitle}>Bukti Transfer</Text>
                        <Image source={{ uri: myMember.distributionProof }} style={styles.proofImage} />
                    </View>
                )}

                {/* Dispute Input */}
                {showDisputeInput && (
                    <View style={styles.disputeInputContainer}>
                        <Text style={styles.sectionTitle}>Alasan Pelaporan</Text>
                        <TextInput
                            style={styles.disputeInput}
                            placeholder="Contoh: Dana belum masuk, nominal tidak sesuai..."
                            value={disputeReason}
                            onChangeText={setDisputeReason}
                            multiline
                            numberOfLines={3}
                        />
                    </View>
                )}

                {/* Action Buttons */}
                <View style={styles.actions}>
                    {!showDisputeInput ? (
                        <>
                            <Pressable style={styles.approveButton} onPress={handleApprove}>
                                <Ionicons name="checkmark-circle" size={20} color={colors.neutral.white} />
                                <Text style={styles.approveButtonText}>Dana Diterima</Text>
                            </Pressable>
                            <Pressable style={styles.disputeButton} onPress={() => setShowDisputeInput(true)}>
                                <Ionicons name="alert-circle" size={20} color={colors.error} />
                                <Text style={styles.disputeButtonText}>Laporkan Masalah</Text>
                            </Pressable>
                        </>
                    ) : (
                        <>
                            <Pressable style={styles.cancelButton} onPress={() => setShowDisputeInput(false)}>
                                <Text style={styles.cancelButtonText}>Batal</Text>
                            </Pressable>
                            <Pressable style={styles.confirmDisputeButton} onPress={handleDispute}>
                                <Text style={styles.confirmDisputeButtonText}>Kirim Laporan</Text>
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
    statusIcon: {
        marginBottom: spacing.md,
    },
    statusTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        textAlign: 'center',
    },
    statusMessage: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        textAlign: 'center',
        marginTop: spacing.sm,
    },
    statusSubMessage: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        textAlign: 'center',
        marginTop: spacing.sm,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: spacing.md,
    },
    amountCard: {
        backgroundColor: colors.success,
        borderRadius: borderRadius.xl,
        padding: spacing.xl,
        alignItems: 'center',
        marginBottom: spacing.lg,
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
    groupName: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.7)',
        marginTop: spacing.sm,
    },
    infoCard: {
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        marginBottom: spacing.lg,
        ...shadows.sm,
    },
    sectionTitle: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginBottom: spacing.sm,
    },
    adminRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.neutral.gray300,
        marginRight: spacing.md,
    },
    adminName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    proofSection: {
        marginBottom: spacing.lg,
    },
    proofImage: {
        width: '100%',
        height: 250,
        borderRadius: borderRadius.lg,
        resizeMode: 'contain',
        backgroundColor: colors.neutral.gray200,
    },
    disputeInputContainer: {
        marginBottom: spacing.lg,
    },
    disputeInput: {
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
        gap: spacing.md,
    },
    approveButton: {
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
    disputeButton: {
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
    disputeButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.error,
    },
    cancelButton: {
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
    confirmDisputeButton: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.error,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
    },
    confirmDisputeButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
    },
});
