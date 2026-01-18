import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, SectionList, ActivityIndicator, Pressable, ScrollView, FlatList } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { formatCurrency } from '../utils/currency';
import { activityService, ActivityItem } from '../services/activityService';
import { useApp } from '../context/AppContext';

type FilterType = 'all' | 'contribution' | 'withdrawal' | 'join';
type DateRangeType = 'all' | 'week' | 'month';
type SortOrderType = 'desc' | 'asc';

const filterOptions: { key: FilterType; label: string; icon: any }[] = [
    { key: 'all', label: 'Semua', icon: 'apps-outline' },
    { key: 'contribution', label: 'Simpanan', icon: 'wallet-outline' },
    { key: 'withdrawal', label: 'Pencairan', icon: 'cash-outline' },
    { key: 'join', label: 'Bergabung', icon: 'person-add-outline' },
];

const dateRangeOptions: { key: DateRangeType; label: string }[] = [
    { key: 'all', label: 'Semua Waktu' },
    { key: 'week', label: '7 Hari' },
    { key: 'month', label: '30 Hari' },
];

export default function HistoryPage() {
    const { user } = useApp();
    const [activities, setActivities] = useState<ActivityItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<FilterType>('all');
    const [dateRange, setDateRange] = useState<DateRangeType>('all');
    const [sortOrder, setSortOrder] = useState<SortOrderType>('desc');

    useEffect(() => {
        if (user) {
            loadHistory();
        }
    }, [user]);

    const loadHistory = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const data = await activityService.getUserActivities(user.id);
            setActivities(data);
        } catch (error) {
            console.error('Error loading history:', error);
        } finally {
            setLoading(false);
        }
    };

    const processedActivities = useMemo(() => {
        let result = activities;

        // Filter by type
        if (filter !== 'all') {
            result = result.filter(a => a.type === filter);
        }

        // Filter by date range
        if (dateRange !== 'all') {
            const now = new Date();
            const cutoff = new Date();
            if (dateRange === 'week') {
                cutoff.setDate(now.getDate() - 7);
            } else if (dateRange === 'month') {
                cutoff.setDate(now.getDate() - 30);
            }
            result = result.filter(a => new Date(a.createdAt) >= cutoff);
        }

        // Sort
        result = [...result].sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();
            return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
        });

        return result;
    }, [activities, filter, dateRange, sortOrder]);

    const getIcon = (type: ActivityItem['type']) => {
        switch (type) {
            case 'contribution': return 'wallet-outline';
            case 'withdrawal': return 'cash-outline';
            case 'join': return 'person-add-outline';
            default: return 'document-outline';
        }
    };

    const getLabel = (type: ActivityItem['type']) => {
        switch (type) {
            case 'contribution': return 'Simpanan';
            case 'withdrawal': return 'Pencairan';
            case 'join': return 'Bergabung';
            default: return 'Aktivitas';
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <View style={styles.loadingContainer}>
                    <LinearGradient
                        colors={['#E9D5FF', '#FBCFE8']}
                        style={StyleSheet.absoluteFill}
                    />
                    <ActivityIndicator size="large" color={colors.primary.purple} />
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#E9D5FF', '#FBCFE8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            {/* Category Filters */}
            <View style={styles.filterBarContainer}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filterBarContent}
                    style={styles.filterBarScroll}
                >
                    {filterOptions.map(f => (
                        <Pressable key={f.key} onPress={() => setFilter(f.key)}>
                            {filter === f.key ? (
                                <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.filterChipActive}>
                                    <Ionicons name={f.icon} size={16} color={colors.neutral.white} />
                                    <Text style={styles.filterChipTextActive}>{f.label}</Text>
                                </LinearGradient>
                            ) : (
                                <View style={styles.filterChip}>
                                    <Ionicons name={f.icon} size={16} color={colors.neutral.gray600} />
                                    <Text style={styles.filterChipText}>{f.label}</Text>
                                </View>
                            )}
                        </Pressable>
                    ))}
                </ScrollView>
            </View>

            {/* Date Range & Sort Bar */}
            <View style={styles.secondaryFilterBar}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.secondaryFilterContent}>
                    {dateRangeOptions.map(d => (
                        <Pressable
                            key={d.key}
                            style={[styles.secondaryChip, dateRange === d.key && styles.secondaryChipActive]}
                            onPress={() => setDateRange(d.key)}
                        >
                            <Text style={[styles.secondaryChipText, dateRange === d.key && styles.secondaryChipTextActive]}>{d.label}</Text>
                        </Pressable>
                    ))}
                    <View style={styles.sortDivider} />
                    <Pressable style={styles.sortButton} onPress={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}>
                        <Ionicons name={sortOrder === 'desc' ? 'arrow-down-outline' : 'arrow-up-outline'} size={18} color={colors.primary.purple} />
                        <Text style={styles.sortButtonText}>{sortOrder === 'desc' ? 'Terbaru' : 'Terlama'}</Text>
                    </Pressable>
                </ScrollView>
            </View>

            {processedActivities.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Ionicons name="receipt-outline" size={64} color={colors.neutral.gray300} />
                    <Text style={styles.emptyTitle}>Belum Ada Aktivitas</Text>
                    <Text style={styles.emptyMessage}>
                        Tidak ada aktivitas yang cocok dengan filter Anda.
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={processedActivities}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    renderItem={({ item }) => (
                        <View style={styles.item}>
                            <View style={[styles.iconContainer, { backgroundColor: colors.primary.purple + '20' }]}>
                                <Ionicons name={getIcon(item.type)} size={24} color={colors.primary.purple} />
                            </View>
                            <View style={styles.details}>
                                <Text style={styles.groupName}>{item.groupName}</Text>
                                <View style={styles.statusRow}>
                                    <Text style={styles.typeLabel}>{getLabel(item.type)}</Text>
                                    <Text style={styles.dateLabel}>{formatDate(item.createdAt)}</Text>
                                </View>
                            </View>
                            {item.amount !== undefined && (
                                <Text style={[styles.amount, { color: colors.primary.purple }]}>
                                    {item.type === 'contribution' ? '+' : '-'}{formatCurrency(item.amount)}
                                </Text>
                            )}
                        </View>
                    )}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    filterBarContainer: {
        height: 50,
    },
    filterBarScroll: {
        flexGrow: 0,
    },
    filterBarContent: {
        flexDirection: 'row',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        gap: spacing.sm,
    },
    filterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    filterChipActive: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
    },
    filterChipText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        fontWeight: typography.fontWeights.medium as any,
    },
    filterChipTextActive: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.bold as any,
    },
    secondaryFilterBar: {
        paddingBottom: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.gray100,
    },
    secondaryFilterContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        gap: spacing.sm,
    },
    secondaryChip: {
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.md,
        backgroundColor: colors.neutral.gray100,
    },
    secondaryChipActive: {
        backgroundColor: colors.primary.purple + '20',
    },
    secondaryChipText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray600,
    },
    secondaryChipTextActive: {
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.bold as any,
    },
    sortDivider: {
        width: 1,
        height: 20,
        backgroundColor: colors.neutral.gray300,
        marginHorizontal: spacing.xs,
    },
    sortButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.md,
        backgroundColor: colors.primary.pinkLight,
    },
    sortButtonText: {
        fontSize: typography.fontSizes.xs,
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.medium as any,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
    },
    emptyTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray700,
        marginTop: spacing.md,
    },
    emptyMessage: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray500,
        textAlign: 'center',
        marginTop: spacing.xs,
    },
    listContent: {
        padding: spacing.md,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        ...shadows.sm,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    details: {
        flex: 1,
    },
    groupName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: 2,
    },
    typeLabel: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
    },
    dateLabel: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray400,
    },
    amount: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
    },
});
