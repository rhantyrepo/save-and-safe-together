import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, Image } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { formatCurrency } from '../utils/currency';
import { FullScreenImageModal } from './FullScreenImageModal';

interface MemberConfirmReceiveModalProps {
    visible: boolean;
    onClose: () => void;
    amount: number;
    proofUrl?: string;
    onConfirm: () => void;
    onReportIssue: () => void;
    showButtons?: boolean;
    title?: string;
}

export const MemberConfirmReceiveModal = ({
    visible,
    onClose,
    amount,
    proofUrl,
    onConfirm,
    onReportIssue,
    showButtons = true,
    title = 'Konfirmasi Penerimaan'
}: MemberConfirmReceiveModalProps) => {
    const [fullScreenVisible, setFullScreenVisible] = useState(false);

    if (!visible) return null;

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
                        <Text style={styles.title}>{title}</Text>
                        <Pressable onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.neutral.white} />
                        </Pressable>
                    </View>

                    <View style={styles.content}>
                        <View style={styles.iconCircle}>
                            <Ionicons name="cash" size={48} color={colors.neutral.white} />
                        </View>

                        <View style={styles.amountSection}>
                            <Text style={styles.amountLabel}>Anda Menerima Dana Sebesar:</Text>
                            <Text style={styles.amountValue}>{formatCurrency(amount)}</Text>
                        </View>

                        {proofUrl && (
                            <View style={styles.proofSection}>
                                <Text style={styles.proofLabel}>Bukti Transfer dari Admin (Tap untuk Perbesar)</Text>
                                <Pressable onPress={() => setFullScreenVisible(true)}>
                                    <Image source={{ uri: proofUrl }} style={styles.proofImage} />
                                </Pressable>
                            </View>
                        )}

                        <View style={styles.messageCard}>
                            <Text style={styles.messageText}>
                                Mohon konfirmasi jika Anda sudah menerima dana tersebut di rekening atau e-wallet Anda.
                            </Text>
                        </View>
                    </View>

                    {showButtons && (
                        <View style={styles.footer}>
                            <Pressable style={styles.confirmButton} onPress={onConfirm}>
                                <Ionicons name="checkmark-circle" size={20} color={colors.primary.purpleDark} />
                                <Text style={styles.confirmButtonText}>Ya, Sudah Saya Terima</Text>
                            </Pressable>

                            <Pressable style={styles.reportButton} onPress={onReportIssue}>
                                <Ionicons name="alert-circle-outline" size={20} color="#FF8A80" />
                                <Text style={styles.reportButtonText}>Laporkan Masalah</Text>
                            </Pressable>

                            <Pressable style={styles.laterButton} onPress={onClose}>
                                <Text style={styles.laterButtonText}>Nanti Saja</Text>
                            </Pressable>
                        </View>
                    )}
                </LinearGradient>

                {proofUrl && (
                    <FullScreenImageModal
                        visible={fullScreenVisible}
                        onClose={() => setFullScreenVisible(false)}
                        imageUrl={proofUrl}
                    />
                )}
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
    content: {
        padding: spacing.xl,
        alignItems: 'center',
    },
    iconCircle: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.xl,
        ...shadows.sm,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    amountSection: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    amountLabel: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    amountValue: {
        fontSize: typography.fontSizes['3xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: '#4ADE80',
    },
    proofSection: {
        width: '100%',
        marginBottom: spacing.xl,
    },
    proofLabel: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: 'rgba(255,255,255,0.9)',
        marginBottom: spacing.sm,
    },
    proofImage: {
        width: '100%',
        height: 180,
        borderRadius: borderRadius.xl,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    messageCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        width: '100%',
    },
    messageText: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
        lineHeight: 20,
    },
    footer: {
        padding: spacing.xl,
        gap: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
    },
    confirmButton: {
        backgroundColor: colors.neutral.white,
        height: 52,
        borderRadius: borderRadius.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        ...shadows.md,
    },
    confirmButtonText: {
        color: colors.primary.purpleDark,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    reportButton: {
        backgroundColor: 'transparent',
        height: 48,
        borderRadius: borderRadius.lg,
        borderWidth: 2,
        borderColor: '#FF8A80',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
    },
    reportButtonText: {
        color: '#FF8A80',
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
    },
    laterButton: {
        backgroundColor: 'transparent',
        height: 44,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    laterButtonText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.medium as any,
    },
});
