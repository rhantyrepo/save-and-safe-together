import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, Image } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { formatCurrency } from '../utils/currency';

interface MemberConfirmWithdrawModalProps {
    visible: boolean;
    onClose: () => void;
    amount: number;
    onConfirm: () => void;
}

export const MemberConfirmWithdrawModal = ({ visible, onClose, amount, onConfirm }: MemberConfirmWithdrawModalProps) => {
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
                    colors={['rgba(255, 182, 217, 0.9)', 'rgba(192, 132, 252, 0.85)', 'rgba(255, 182, 217, 0.9)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.modalContent}
                >
                    <View style={styles.header}>
                        <Text style={styles.title}>Konfirmasi Penerimaan</Text>
                        <Pressable onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.neutral.white} />
                        </Pressable>
                    </View>

                    <View style={styles.illustration}>
                        <View style={styles.iconCircle}>
                            <Ionicons name="cash" size={40} color={colors.neutral.white} />
                        </View>
                    </View>

                    <View style={styles.infoSection}>
                        <Text style={styles.infoLabel}>Anda Menerima Pembagian Dana Sebesar:</Text>
                        <Text style={styles.amountText}>{formatCurrency(amount)}</Text>
                    </View>

                    <View style={styles.messageCard}>
                        <Text style={styles.messageText}>
                            Mohon konfirmasi jika Anda sudah menerima dana tersebut di rekening/e-wallet Anda.
                        </Text>
                    </View>

                    <View style={styles.footer}>
                        <Pressable
                            style={[styles.actionButton, styles.confirmButton]}
                            onPress={onConfirm}
                        >
                            <Ionicons name="checkmark-circle" size={20} color={colors.neutral.white} />
                            <Text style={styles.confirmButtonText}>Ya, Sudah Saya Terima</Text>
                        </Pressable>

                        <Pressable
                            style={[styles.actionButton, styles.cancelButton]}
                            onPress={onClose}
                        >
                            <Text style={styles.cancelButtonText}>Nanti Saja</Text>
                        </Pressable>
                    </View>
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
        maxWidth: 360,
        padding: spacing.xl,
        ...shadows.lg,
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        marginBottom: spacing.xl,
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
    illustration: {
        marginBottom: spacing.xl,
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.sm,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    infoSection: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    infoLabel: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    amountText: {
        fontSize: typography.fontSizes['3xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: '#4ADE80',
    },
    messageCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        marginBottom: spacing.xl,
    },
    messageText: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
        lineHeight: 20,
    },
    footer: {
        width: '100%',
        gap: spacing.md,
    },
    actionButton: {
        width: '100%',
        height: 52,
        borderRadius: borderRadius.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    confirmButton: {
        backgroundColor: colors.success,
    },
    confirmButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
    cancelButton: {
        backgroundColor: 'transparent',
    },
    cancelButtonText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.medium as any,
    },
});
