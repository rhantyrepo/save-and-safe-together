import React, { memo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, borderRadius, spacing, shadows, gradients } from '../constants/theme';

interface GlassCardProps {
    children: React.ReactNode;
    style?: ViewStyle;
    contentStyle?: ViewStyle;
    intensity?: number; // Blur intensity: lower = better performance
    variant?: 'light' | 'medium' | 'gradient';
}

// Memoized for performance - prevents unnecessary re-renders
export const GlassCard = memo<GlassCardProps>(({
    children,
    style,
    contentStyle,
    intensity = 60, // Refined frost intensity
    variant = 'light'
}) => {
    const isGradient = variant === 'gradient';
    // Match the refined frosted glass color
    const backgroundColor = variant === 'light' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.7)';

    if (isGradient) {
        return (
            <LinearGradient
                colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.8)']} // Glassy gradient
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.container, style]}
            >
                <BlurView intensity={intensity} style={StyleSheet.absoluteFill} tint="light" />
                <View style={[styles.content, { backgroundColor: 'transparent' }, contentStyle]}>
                    {children}
                </View>
            </LinearGradient>
        );
    }

    return (
        <View style={[styles.container, style]}>
            <BlurView intensity={intensity} style={StyleSheet.absoluteFill} tint="light" />

            {/* Content container */}
            <View style={[styles.content, { backgroundColor }, contentStyle]}>
                {children}
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        ...shadows.sm,
    },
    content: {
        borderRadius: borderRadius.lg,
        padding: spacing.md,
    },
});

GlassCard.displayName = 'GlassCard';
