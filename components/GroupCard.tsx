import React, { memo } from 'react';
import { View, Image, Text, StyleSheet, Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Group } from '../types';
import { AnimatedProgress } from './AnimatedProgress';
import { colors, borderRadius, spacing, typography, shadows, gradients } from '../constants/theme';
import { formatCurrency } from '../utils/currency';
import { LinearGradient } from 'expo-linear-gradient';

interface GroupCardProps {
    group: Group;
    onPress: () => void;
}

// Memoized to prevent re-renders when parent updates
export const GroupCard = memo<GroupCardProps>(({ group, onPress }) => {
    const currentAmount = Number(group.current_amount ?? group.currentAmount ?? 0);
    const targetAmount = Number(group.target_amount ?? group.targetAmount ?? 0);
    const title = group.title ?? group.name ?? 'Grup Tanpa Nama';
    const memberCount = group.member_count ?? group.memberCount ?? 0;

    const progress = targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0;
    const isCompleted = progress >= 100;

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.wrapper,
                pressed && styles.pressed,
            ]}
        >
            <LinearGradient
                colors={gradients.card}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.container}
            >
                {/* Group thumbnail */}
                <View style={styles.thumbnailContainer}>
                    {group.thumbnail ? (
                        <Image
                            source={{ uri: group.thumbnail }}
                            style={styles.thumbnail}
                            resizeMode="cover"
                        />
                    ) : (
                        <View style={[styles.thumbnail, styles.placeholderThumbnail]}>
                            <Ionicons name="people" size={40} color={colors.primary.purple} />
                        </View>
                    )}
                    {isCompleted && (
                        <View style={styles.completedBadgeOverlay}>
                            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                        </View>
                    )}
                </View>

                {/* Group info */}
                <View style={styles.content}>
                    <View style={styles.headerRow}>
                        <Text style={[styles.groupName, { color: colors.neutral.white }]} numberOfLines={1}>
                            {title}
                        </Text>
                        <View style={[styles.statusBadge, isCompleted ? styles.statusBadgeCompleted : styles.statusBadgeActive]}>
                            <Text style={[styles.statusBadgeText, isCompleted ? styles.statusBadgeTextCompleted : styles.statusBadgeTextActive]}>
                                {isCompleted ? 'Selesai' : 'Aktif'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.amountRow}>
                        <Text style={[styles.currentAmount, { color: colors.neutral.white }]}>
                            {formatCurrency(currentAmount)}
                        </Text>
                        <Text style={[styles.targetAmount, { color: 'rgba(255, 255, 255, 0.7)' }]}>
                            / {formatCurrency(targetAmount)}
                        </Text>
                    </View>

                    <View style={styles.progressBarWrapper}>
                        <View style={[styles.progressBar, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]}>
                            {isCompleted ? (
                                <View style={[styles.progressFill, styles.progressFillCompleted, { width: '100%' }]} />
                            ) : (
                                <View
                                    style={[styles.progressFill, { width: `${Math.min(progress, 100)}%`, backgroundColor: colors.neutral.white }]}
                                />
                            )}
                        </View>
                        <Text style={[styles.progressText, { color: colors.neutral.white }, isCompleted && styles.progressTextCompleted]}>
                            {Math.round(progress)}%
                        </Text>
                    </View>

                    <View style={styles.footer}>
                        <View style={styles.memberCountContainer}>
                            <Ionicons name="people-outline" size={14} color="rgba(255, 255, 255, 0.7)" />
                            <Text style={[styles.memberCount, { color: 'rgba(255, 255, 255, 0.7)' }]}>
                                {memberCount} Anggota
                            </Text>
                        </View>
                    </View>
                </View>
            </LinearGradient>
        </Pressable>
    );
});

const styles = StyleSheet.create({
    wrapper: {
        borderRadius: borderRadius.xl,
        marginBottom: spacing.md,
        ...shadows.sm,
        backgroundColor: 'transparent', // Let gradient show
    },
    container: {
        flexDirection: 'row',
        borderRadius: borderRadius.xl,
        padding: spacing.md,
    },
    pressed: {
        opacity: 0.9,
        transform: [{ scale: 0.98 }],
    },
    thumbnailContainer: {
        position: 'relative',
    },
    thumbnail: {
        width: 90,
        height: 90,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.neutral.gray100,
    },
    placeholderThumbnail: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary.pinkLight,
    },
    completedBadgeOverlay: {
        position: 'absolute',
        top: -5,
        right: -5,
        backgroundColor: colors.neutral.white,
        borderRadius: 12,
        padding: 2,
        ...shadows.sm,
    },
    content: {
        flex: 1,
        marginLeft: spacing.lg,
        justifyContent: 'space-between',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    groupName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        flex: 1,
        marginRight: spacing.sm,
    },
    statusBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.full,
    },
    statusBadgeActive: {
        backgroundColor: colors.primary.pinkLight,
    },
    statusBadgeCompleted: {
        backgroundColor: colors.success + '20',
    },
    statusBadgeText: {
        fontSize: 10,
        fontWeight: typography.fontWeights.bold as any,
    },
    statusBadgeTextActive: {
        color: colors.primary.purple,
    },
    statusBadgeTextCompleted: {
        color: colors.success,
    },
    amountRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: spacing.sm,
    },
    currentAmount: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    targetAmount: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        marginLeft: 4,
    },
    progressBarWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.xs,
    },
    progressBar: {
        flex: 1,
        height: 6,
        backgroundColor: colors.neutral.gray100,
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 3,
    },
    progressFillActive: {
        backgroundColor: colors.primary.purple, // In a real app we'd use a Gradient component, for now a solid color matching the theme
    },
    progressFillCompleted: {
        backgroundColor: colors.success,
    },
    progressText: {
        fontSize: 10,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
        width: 30,
        textAlign: 'right',
    },
    progressTextCompleted: {
        color: colors.success,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    memberCountContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    memberCount: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray600,
    },
});

GroupCard.displayName = 'GroupCard';
