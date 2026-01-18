import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, Image, ScrollView, Platform } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { formatCurrency } from '../utils/currency';

// Interface update
interface AdminVerifyModalProps {
    visible: boolean;
    onClose: () => void;
    contribution: any; // The contribution to verify
    onApprove: (id: string) => void;
    onReject: (id: string) => void;
    isAdmin?: boolean;
}

export const AdminVerifyModal = ({ visible, onClose, contribution, onApprove, onReject, isAdmin = false }: AdminVerifyModalProps) => {
    if (!visible || !contribution) return null;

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
                    <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                    <View style={styles.header}>
                        <Text style={styles.title}>
                            {isAdmin ? 'Verifikasi Kontribusi' : 'Detail Kontribusi'}
                        </Text>
                        <Pressable onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.neutral.white} />
                        </Pressable>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={styles.userSection}>
                            <View style={styles.avatar}>
                                <Ionicons name="person" size={24} color={colors.neutral.white} />
                            </View>
                            <View>
                                <Text style={styles.userName}>{contribution.profiles?.full_name || 'Anggota'}</Text>
                                <Text style={styles.userEmail}>{contribution.profiles?.email || ''}</Text>
                            </View>
                        </View>

                        <View style={styles.divider} />

                        <View style={styles.detailsSection}>
                            <View style={styles.detailItem}>
                                <Text style={styles.label}>Nominal Kontribusi</Text>
                                <View style={styles.readOnlyInput}>
                                    <Text style={styles.currencyPrefix}>Rp</Text>
                                    <Text style={styles.amountText}>{formatCurrency(Number(contribution.amount)).replace('Rp', '').trim()}</Text>
                                    <Ionicons name="lock-closed" size={14} color="rgba(255,255,255,0.5)" style={styles.lockIcon} />
                                </View>
                                <Text style={styles.helperText}>Nominal ini sesuai dengan yang diinput oleh anggota.</Text>
                            </View>

                            <View style={styles.detailItem}>
                                <Text style={styles.label}>Bukti Transfer</Text>
                                {contribution.proof_url ? (
                                    <Pressable style={styles.proofContainer}>
                                        <Image source={{ uri: contribution.proof_url }} style={styles.proofImage} />
                                        <View style={styles.zoomOverlay}>
                                            <Ionicons name="expand" size={20} color={colors.neutral.white} />
                                            <Text style={styles.zoomText}>Ketuk untuk perbesar</Text>
                                        </View>
                                    </Pressable>
                                ) : (
                                    <View style={styles.noProofBox}>
                                        <Ionicons name="alert-circle-outline" size={24} color="rgba(255,255,255,0.5)" />
                                        <Text style={styles.noProofText}>Tidak ada bukti lampiran</Text>
                                    </View>
                                )}
                            </View>
                        </View>

                        {isAdmin ? (
                            <View style={styles.footer}>
                                <Pressable
                                    style={[styles.actionButton, styles.rejectButton]}
                                    onPress={() => onReject(contribution.id)}
                                >
                                    <Ionicons name="close-circle" size={20} color="#FF8A80" />
                                    <Text style={styles.rejectButtonText}>Tolak</Text>
                                </Pressable>

                                <Pressable
                                    style={[styles.actionButton, styles.approveButton]}
                                    onPress={() => onApprove(contribution.id)}
                                >
                                    <Ionicons name="checkmark-circle" size={20} color={colors.primary.purpleDark} />
                                    <Text style={styles.approveButtonText}>Setujui</Text>
                                </Pressable>
                            </View>
                        ) : (
                            <View style={styles.footer}>
                                <Pressable
                                    style={[styles.actionButton, styles.approveButton]}
                                    onPress={onClose}
                                >
                                    <Text style={styles.approveButtonText}>Tutup</Text>
                                </Pressable>
                            </View>
                        )}

                        <Text style={styles.warningNote}>
                            Pastikan dana sudah benar-benar masuk ke rekening Anda sebelum menyetujui.
                        </Text>
                    </ScrollView>
                </LinearGradient>
            </View>
        </Modal>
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
        maxWidth: 400,
        padding: spacing.xl,
        ...shadows.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    closeButton: {
        padding: 4,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.full,
    },
    userSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        marginBottom: spacing.md,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    userName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    userEmail: {
        fontSize: typography.fontSizes.xs,
        color: 'rgba(255,255,255,0.7)',
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.2)',
        marginVertical: spacing.md,
    },
    detailsSection: {
        gap: spacing.lg,
    },
    detailItem: {
        gap: spacing.xs,
    },
    label: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.semibold as any,
        color: 'rgba(255,255,255,0.8)',
        textTransform: 'uppercase',
    },
    readOnlyInput: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    currencyPrefix: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: 'rgba(255,255,255,0.6)',
        marginRight: spacing.xs,
    },
    amountText: {
        flex: 1,
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    lockIcon: {
        opacity: 0.5,
    },
    helperText: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.6)',
    },
    proofContainer: {
        width: '100%',
        height: 250,
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        position: 'relative',
    },
    proofImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    zoomOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        gap: 6,
    },
    zoomText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.medium as any,
    },
    noProofBox: {
        height: 100,
        borderRadius: borderRadius.lg,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    noProofText: {
        fontSize: typography.fontSizes.xs,
        color: 'rgba(255,255,255,0.5)',
    },
    footer: {
        flexDirection: 'row',
        gap: spacing.md,
        marginTop: spacing.xl,
    },
    actionButton: {
        flex: 1,
        height: 52,
        borderRadius: borderRadius.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    approveButton: {
        backgroundColor: colors.neutral.white,
    },
    approveButtonText: {
        color: colors.primary.purpleDark,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    rejectButton: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#FF8A80',
    },
    rejectButtonText: {
        color: '#FF8A80',
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    warningNote: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.6)',
        textAlign: 'center',
        marginTop: spacing.md,
        fontStyle: 'italic',
    }
});
