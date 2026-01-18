import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, borderRadius, shadows } from '../constants/theme';

interface CustomSnackbarProps {
    visible: boolean;
    message: string;
    type?: 'success' | 'error' | 'info';
    onDismiss?: () => void;
    duration?: number;
}

export const CustomSnackbar: React.FC<CustomSnackbarProps> = ({
    visible,
    message,
    type = 'success',
    onDismiss,
    duration = 3000
}) => {
    const translateY = useRef(new Animated.Value(100)).current;

    useEffect(() => {
        if (visible) {
            Animated.spring(translateY, {
                toValue: 0,
                useNativeDriver: true,
                bounciness: 8
            }).start();

            const timer = setTimeout(() => {
                Animated.timing(translateY, {
                    toValue: 100,
                    duration: 250,
                    useNativeDriver: true
                }).start(({ finished }) => {
                    if (finished && onDismiss) {
                        onDismiss();
                    }
                });
            }, duration);

            return () => clearTimeout(timer);
        } else {
            Animated.timing(translateY, {
                toValue: 100,
                duration: 250,
                useNativeDriver: true
            }).start();
        }
    }, [visible, duration, onDismiss]);

    const getGradientColors = () => {
        switch (type) {
            case 'error': return ['#EF4444', '#B91C1C'] as const;
            case 'info': return ['#3B82F6', '#2563EB'] as const;
            case 'success':
            default: return ['#10B981', '#059669'] as const;
        }
    };

    const getIcon = () => {
        switch (type) {
            case 'error': return 'alert-circle';
            case 'info': return 'information-circle';
            case 'success': return 'checkmark-circle';
        }
    };

    if (!visible) return null;

    return (
        <Animated.View style={[styles.container, { transform: [{ translateY }] }]}>
            <LinearGradient
                colors={getGradientColors()}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.content}
            >
                <Ionicons name={getIcon()} size={20} color={colors.neutral.white} />
                <Text style={styles.message}>{message}</Text>
            </LinearGradient>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 90, // Above bottom nav
        left: spacing.lg,
        right: spacing.lg,
        alignItems: 'center',
        zIndex: 9999,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        gap: spacing.sm,
        borderRadius: 100, // Pill shape
        ...shadows.md,
    },
    message: {
        color: colors.neutral.white,
        fontSize: 14,
        fontWeight: '600',
    }
});
