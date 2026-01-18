import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../constants/theme';
import { GlassCard } from './GlassCard';

interface BentoItemProps {
    title: string;
    value: string | number;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    description?: string;
    onPress?: () => void;
    size?: 'small' | 'large';
}

export const BentoItem = ({ title, value, icon, color, description, onPress, size = 'small' }: BentoItemProps) => {
    return (
        <Pressable
            style={[
                styles.itemContainer,
                size === 'large' ? styles.largeItem : styles.smallItem,
            ]}
            onPress={onPress}
        >
            <GlassCard
                style={styles.itemInner}
                contentStyle={{ flex: 1, padding: spacing.md }}
                variant="gradient"
            >
                <View style={styles.header}>
                    <View style={[styles.iconContainer, { backgroundColor: 'rgba(124, 58, 237, 0.1)' }]}>
                        <Ionicons name={icon} size={18} color={colors.primary.purple} />
                    </View>
                    <Text numberOfLines={1} style={styles.itemTitle}>{title}</Text>
                </View>

                <View style={styles.content}>
                    <Text style={styles.itemValue}>{value}</Text>
                    {description && <Text style={styles.itemDesc}>{description}</Text>}
                </View>
            </GlassCard>
        </Pressable>
    );
};

export const InsightBento = ({ children }: { children: React.ReactNode }) => {
    return (
        <View style={styles.grid}>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginTop: spacing.md,
    },
    itemContainer: {
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
    },
    smallItem: {
        width: '48%',
        aspectRatio: 1.4,
    },
    largeItem: {
        width: '100%',
        minHeight: 80,
    },
    itemInner: {
        flex: 1,
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        ...shadows.sm,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginBottom: spacing.sm,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemValue: {
        fontSize: 24,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        textAlign: 'center',
    },
    itemTitle: {
        fontSize: 11,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray600,
        flex: 1,
    },
    itemDesc: {
        fontSize: 10,
        color: colors.neutral.gray400,
        marginTop: 2,
        textAlign: 'center',
    },
});
