import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { GlassCard } from './GlassCard';

interface ConfirmDialogProps {
    visible: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel: () => void;
    type?: 'default' | 'destructive' | 'success';
    icon?: keyof typeof Ionicons.glyphMap;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    visible,
    title,
    message,
    confirmText = 'Ya',
    cancelText = 'Batal',
    onConfirm,
    onCancel,
    type = 'default',
    icon
}) => {
    const getIconColor = () => {
        if (type === 'destructive') return colors.error;
        if (type === 'success') return colors.success;
        return colors.primary.purple;
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onCancel}
        >
            <View style={styles.overlay}>
                <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
                <Pressable style={styles.backdrop} onPress={onCancel} />

                <View style={styles.cardContainer}>
                    <GlassCard style={styles.card}>
                        {icon && (
                            <View style={[styles.iconContainer, { backgroundColor: `${getIconColor()}20` }]}>
                                <Ionicons name={icon} size={32} color={getIconColor()} />
                            </View>
                        )}

                        <Text style={styles.title}>{title}</Text>
                        <Text style={styles.message}>{message}</Text>

                        <View style={styles.buttonRow}>
                            <Pressable
                                style={[styles.button, styles.cancelButton]}
                                onPress={onCancel}
                            >
                                <Text style={styles.cancelButtonText}>{cancelText}</Text>
                            </Pressable>

                            <Pressable
                                style={[
                                    styles.button,
                                    type === 'destructive' ? styles.confirmButtonDestructive : styles.confirmButton
                                ]}
                                onPress={onConfirm}
                            >
                                <Text style={styles.confirmButtonText}>{confirmText}</Text>
                            </Pressable>
                        </View>
                    </GlassCard>
                </View>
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
    },
    cardContainer: {
        width: '100%',
        maxWidth: 400,
    },
    card: {
        padding: spacing.xl,
        alignItems: 'center',
        borderRadius: borderRadius.xl * 1.5,
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.md,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    message: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray600,
        textAlign: 'center',
        marginBottom: spacing.xl,
        lineHeight: 22,
    },
    buttonRow: {
        flexDirection: 'row',
        gap: spacing.md,
        width: '100%',
    },
    button: {
        flex: 1,
        height: 50,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.sm,
    },
    confirmButton: {
        backgroundColor: colors.primary.purple,
    },
    confirmButtonDestructive: {
        backgroundColor: colors.error,
    },
    cancelButton: {
        backgroundColor: colors.neutral.white,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
    },
    confirmButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    cancelButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray600,
    },
});
