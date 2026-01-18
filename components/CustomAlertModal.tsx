import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, Animated } from 'react-native';
import { BlurView } from 'expo-blur';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';

interface CustomAlertModalProps {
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

export const CustomAlertModal: React.FC<CustomAlertModalProps> = ({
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
    const [scaleValue] = useState(new Animated.Value(0));
    const [opacityValue] = useState(new Animated.Value(0));

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(scaleValue, {
                    toValue: 1,
                    useNativeDriver: true,
                    damping: 15,
                    stiffness: 150
                }),
                Animated.timing(opacityValue, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true
                })
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(scaleValue, {
                    toValue: 0.8,
                    duration: 200,
                    useNativeDriver: true
                }),
                Animated.timing(opacityValue, {
                    toValue: 0,
                    duration: 150,
                    useNativeDriver: true
                })
            ]).start();
        }
    }, [visible]);

    const getIconColor = () => {
        if (type === 'destructive') return colors.error;
        if (type === 'success') return colors.success;
        return colors.primary.purple;
    };

    const getIcon = () => {
        if (icon) return icon;
        if (type === 'destructive') return 'alert-circle';
        if (type === 'success') return 'checkmark-circle';
        return 'information-circle';
    };

    if (!visible) return null;

    return (
        <Modal
            transparent
            visible={visible}
            onRequestClose={onCancel}
            animationType="none" // We handle animation manually
        >
            <View style={styles.overlay}>
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: opacityValue }]}>
                    <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
                    <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
                </Animated.View>

                <Animated.View
                    style={[
                        styles.modalContainer,
                        {
                            transform: [{ scale: scaleValue }],
                            opacity: opacityValue
                        }
                    ]}
                >
                    <LinearGradient
                        colors={['rgba(255, 255, 255, 0.98)', 'rgba(255, 255, 255, 0.95)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.content}
                    >
                        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                        <View style={[styles.iconContainer, { backgroundColor: 'rgba(192, 132, 252, 0.1)' }]}>
                            <Ionicons name={getIcon()} size={32} color={colors.primary.purple} />
                        </View>

                        <Text style={[styles.title, { color: colors.neutral.gray900 }]}>{title}</Text>
                        <Text style={[styles.message, { color: colors.neutral.gray600 }]}>{message}</Text>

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
                                <Text style={[
                                    styles.confirmButtonText,
                                    type === 'destructive' && { color: colors.neutral.white }
                                ]}>{confirmText}</Text>
                            </Pressable>
                        </View>
                    </LinearGradient>
                </Animated.View>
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
    modalContainer: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 24,
        ...shadows.lg,
        overflow: 'hidden',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    content: {
        padding: spacing.xl,
        alignItems: 'center',
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.neutral.white,
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    message: {
        fontSize: 15,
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
        paddingVertical: 14,
        borderRadius: 14, // Soft rounded buttons
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: 'transparent',
    },
    cancelButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.neutral.gray500,
    },
    confirmButton: {
        backgroundColor: colors.primary.purple,
    },
    confirmButtonDestructive: {
        backgroundColor: colors.error,
    },
    confirmButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.neutral.white,
    }
});
