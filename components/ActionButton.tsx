import React, { memo } from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, borderRadius, spacing, typography, shadows, gradients } from '../constants/theme';
import { GradientBorderView } from './GradientBorderView';

interface ActionButtonProps {
    icon: any; // Using any to avoid glyphMap type issues with default import
    label: string;
    onPress: () => void;
    style?: ViewStyle;
    variant?: 'primary' | 'secondary';
}

// Memoized for performance
export const ActionButton = memo<ActionButtonProps>(({
    icon,
    label,
    onPress,
    style,
    variant = 'primary'
}) => {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.container,
                style,
                { opacity: pressed ? 0.8 : 1 }
            ]}
        >
            {variant === 'primary' ? (
                <GradientBorderView
                    borderRadius={24}
                    borderWidth={0.8}
                    colors={gradients.primary}
                    style={{ backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center' }}
                    containerStyle={styles.iconContainer}
                >
                    <Ionicons name={icon} size={22} color={colors.neutral.white} />
                </GradientBorderView>
            ) : (
                <GradientBorderView
                    borderRadius={24}
                    borderWidth={0.8}
                    colors={['rgba(0,0,0,0.05)', 'rgba(0,0,0,0.05)']}
                    style={{ backgroundColor: colors.neutral.white, justifyContent: 'center', alignItems: 'center' }}
                    containerStyle={styles.iconContainer}
                >
                    <Ionicons name={icon} size={22} color={colors.neutral.gray800} />
                </GradientBorderView>
            )}
            <Text style={styles.label}>{label}</Text>
        </Pressable>
    );
});

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.sm,
        minWidth: 70,
    },
    iconContainer: {
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.xs,
        // Removed shadow to fix 'pill' artifact
    },
    label: {
        fontSize: typography.fontSizes.xs,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purpleDark,
        textAlign: 'center',
    },
});

ActionButton.displayName = 'ActionButton';
