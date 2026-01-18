import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GlassCard } from '../../components/GlassCard';
import { ActionButton } from '../../components/ActionButton';
import { GradientBorderView } from '../../components/GradientBorderView';

import { GroupSelectionModal } from '../../components/GroupSelectionModal';
import { colors, spacing, typography, borderRadius, shadows } from '../../constants/theme';
import { formatCurrency, formatCurrencyCompact } from '../../utils/currency';
import { Group } from '../../types';
import { useApp } from '../../context/AppContext';
import { groupService } from '../../services/groupService';
import { contributionService } from '../../services/contributionService';
import { authService } from '../../services/authService';
import { GroupCard } from '../../components/GroupCard';
import { SimpleLineChart, SimpleBarChart } from '../../components/DashboardCharts';
import { InsightBento, BentoItem } from '../../components/InsightBento';

export default function DashboardPage() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const { user, groups } = useApp();
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [modalAction, setModalAction] = useState<'contribute' | 'withdraw'>('contribute');
    const [totalSavings, setTotalSavings] = useState(0);
    const [showLogoutButton, setShowLogoutButton] = useState(false);
    const [activityData, setActivityData] = useState<{ labels: string[], values: number[] }>({ labels: [], values: [] });
    const [streak, setStreak] = useState(0);
    const [monthlySavings, setMonthlySavings] = useState(0);
    const [averageSaving, setAverageSaving] = useState(0);

    // Timeout for loading - show logout after 10 seconds
    useEffect(() => {
        const timeout = setTimeout(() => {
            if (loading) {
                setShowLogoutButton(true);
            }
        }, 10000); // 10 seconds

        return () => clearTimeout(timeout);
    }, [loading]);

    useEffect(() => {
        if (user) {
            loadDashboardData();
        }
    }, [user]);

    // Listen for route params to open modal
    useEffect(() => {
        if (params.action === 'contribute' || params.action === 'withdraw') {
            setModalAction(params.action);
            setModalVisible(true);
        }
    }, [params]);

    const loadDashboardData = async () => {
        if (!user) return;

        setLoading(true);
        setShowLogoutButton(false);
        try {
            // Calculate total savings from approved contributions
            const allContributions = await contributionService.getUserContributions(user.id);
            console.log('[Dashboard] All contributions:', allContributions?.length, allContributions);
            const approved = allContributions.filter(c => c.status === 'approved');
            console.log('[Dashboard] Approved contributions:', approved.length);

            const total = approved.reduce((sum, c) => sum + Number(c.amount), 0);
            console.log('[Dashboard] Total savings:', total);
            setTotalSavings(total);

            // Calculate Monthly Savings
            const now = new Date();
            const thisMonth = approved.filter(c => {
                const date = new Date(c.created_at);
                return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
            });
            setMonthlySavings(thisMonth.reduce((sum, c) => sum + Number(c.amount), 0));

            // Calculate Average
            if (approved.length > 0) {
                setAverageSaving(Math.floor(total / approved.length));
            }

            // Calculate Activity Data (Last 7 days)
            const labels: string[] = [];
            const values: number[] = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const dayStr = d.toLocaleDateString('id-ID', { weekday: 'short' });
                labels.push(dayStr);

                const dayTotal = approved
                    .filter(c => {
                        const cDate = new Date(c.created_at);
                        return cDate.getDate() === d.getDate() &&
                            cDate.getMonth() === d.getMonth() &&
                            cDate.getFullYear() === d.getFullYear();
                    })
                    .reduce((sum, c) => sum + Number(c.amount), 0);
                values.push(dayTotal);
            }
            setActivityData({ labels, values });

            // Calculate Streak
            let currentStreak = 0;
            const formatDate = (date: Date) => date.toISOString().split('T')[0];
            const sortedDates = [...new Set(approved.map(c => formatDate(new Date(c.created_at))))].sort().reverse();

            let checkDate = new Date();
            for (let i = 0; i < sortedDates.length; i++) {
                const dateStr = formatDate(checkDate);
                if (sortedDates.includes(dateStr)) {
                    currentStreak++;
                    checkDate.setDate(checkDate.getDate() - 1);
                } else if (i === 0) {
                    // Check if they skipped today but did yesterday
                    checkDate.setDate(checkDate.getDate() - 1);
                    const yesterdayStr = formatDate(checkDate);
                    if (!sortedDates.includes(yesterdayStr)) break;
                } else {
                    break;
                }
            }
            setStreak(currentStreak);

        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await authService.signOut();
        router.replace('/login');
    };

    const totalTarget = (groups || [])
        .filter(g => g.status === 'active')
        .reduce((sum, group) => sum + Number(group.target_amount), 0);

    const handleModalClose = () => {
        setModalVisible(false);
        // Clear route params to allow FAB to reopen modal
        router.setParams({ action: undefined });
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 11) return 'Selamat Pagi';
        if (hour < 15) return 'Selamat Siang';
        if (hour < 19) return 'Selamat Sore';
        return 'Selamat Malam';
    };

    const handleGroupSelect = (group: any) => {
        setModalVisible(false);
        router.push({
            pathname: `/group/${group.id}`,
            params: { action: modalAction }
        });
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <LinearGradient
                    colors={['#E9D5FF', '#FBCFE8']}
                    style={StyleSheet.absoluteFill}
                />
                <ActivityIndicator size="large" color={colors.primary.purple} />
                <Text style={styles.loadingText}>Memuat data...</Text>

                {showLogoutButton && (
                    <View style={styles.logoutContainer}>
                        <Text style={styles.timeoutText}>
                            Terlalu lama? Mungkin ada masalah dengan sesi login.
                        </Text>
                        <GradientBorderView
                            borderWidth={1.0}
                            colors={['#EF4444', '#B91C1C']}
                            style={{ backgroundColor: colors.error }}
                            containerStyle={shadows.sm}
                        >
                            <Pressable style={styles.logoutButton} onPress={handleLogout}>
                                <Ionicons name="log-out-outline" size={20} color={colors.neutral.white} />
                                <Text style={styles.logoutButtonText}>Keluar & Login Ulang</Text>
                            </Pressable>
                        </GradientBorderView>
                    </View>
                )}
            </View>
        );
    }

    const safeGroups = groups || [];

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#E9D5FF', '#FBCFE8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Greeting Section */}
                <View style={styles.greetingContainer}>
                    <Text style={styles.greetingText}>
                        {getGreeting()},
                    </Text>
                    <Text style={styles.userNameText}>
                        {user?.name?.split(' ')[0] || 'Teman'}!
                    </Text>
                </View>

                {/* Hero card - Total savings insight */}
                <GlassCard style={styles.heroCard}>
                    <View style={styles.heroHeader}>
                        <View style={styles.heroIconContainer}>
                            <Ionicons name="wallet" size={24} color={colors.primary.purple} />
                        </View>
                        <Text style={styles.heroLabel}>Total Tabungan</Text>
                    </View>
                    <Text style={styles.heroAmount}>{formatCurrency(totalSavings)}</Text>
                    <View style={styles.heroFooter}>
                        <View style={styles.heroStatsContainer}>
                            <BlurView intensity={30} tint="light" style={StyleSheet.absoluteFill} />
                            <View style={styles.heroStatItem}>
                                <Text style={styles.heroStatValue}>{formatCurrencyCompact(totalTarget)}</Text>
                                <Text style={styles.heroStatLabel}>Target</Text>
                            </View>
                            <View style={styles.heroStatDivider} />
                            <View style={styles.heroStatItem}>
                                <Text style={styles.heroStatValue}>{safeGroups.length}</Text>
                                <Text style={styles.heroStatLabel}>Grup Aktif</Text>
                            </View>
                        </View>
                    </View>
                </GlassCard>

                {/* Quick actions */}
                <View style={styles.quickActions}>
                    <ActionButton
                        icon="wallet-outline"
                        label="Nabung"
                        onPress={() => {
                            setModalAction('contribute');
                            setModalVisible(true);
                        }}
                    />
                    <ActionButton
                        icon="cash-outline"
                        label="Cairkan"
                        onPress={() => {
                            setModalAction('withdraw');
                            setModalVisible(true);
                        }}
                    />
                    <ActionButton
                        icon="time-outline"
                        label="Riwayat"
                        onPress={() => router.push('/history')}
                    />
                    <ActionButton
                        icon="qr-code-outline"
                        label="Scan QR"
                        onPress={() => router.push('/scan-qr')}
                    />
                </View>

                {/* Insights Bento */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Wawasan Aktivitas</Text>
                    <InsightBento>
                        <BentoItem
                            title="Streak Nabung"
                            value={`${streak} Hari`}
                            icon="flame"
                            color={colors.warning}
                            description="Konsisten adalah kunci!"
                        />
                        <BentoItem
                            title="Bulan Ini"
                            value={formatCurrencyCompact(monthlySavings)}
                            icon="calendar"
                            color={colors.primary.purple}
                        />
                        <BentoItem
                            title="Rata-rata"
                            value={formatCurrencyCompact(averageSaving)}
                            icon="stats-chart"
                            color={colors.success}
                        />
                        <BentoItem
                            title="Grup Aktif"
                            value={safeGroups.length}
                            icon="people"
                            color={colors.primary.pink}
                            onPress={() => router.push('/groups')}
                        />
                    </InsightBento>
                </View>

                {totalSavings === 0 ? (
                    <View style={styles.emptyStateContainer}>
                        <GlassCard style={styles.emptyStateCard}>
                            <View style={styles.emptyStateIcon}>
                                <Ionicons name="sparkles" size={32} color={colors.primary.purple} />
                            </View>
                            <Text style={styles.emptyStateTitle}>Selamat Datang!</Text>
                            <Text style={styles.emptyStateText}>
                                Mulai langkah pertama Anda menuju masa depan finansial yang lebih aman hari ini. Mari buat kontribusi pertama Anda untuk mencerahkan dashboard ini!
                            </Text>
                            <GradientBorderView
                                borderWidth={1.0}
                                style={{ backgroundColor: colors.primary.purple }}
                                containerStyle={{ ...shadows.md, alignSelf: 'center', borderRadius: borderRadius.lg }}
                            >
                                <Pressable
                                    style={styles.emptyStateButton}
                                    onPress={() => {
                                        setModalAction('contribute');
                                        setModalVisible(true);
                                    }}
                                >
                                    <Text style={styles.emptyStateButtonText}>Mulai Menabung</Text>
                                </Pressable>
                            </GradientBorderView>
                        </GlassCard>
                    </View>
                ) : (
                    <>
                        {/* Activity Charts */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>Tren Menabung</Text>
                            </View>
                            <GlassCard style={styles.chartCard}>
                                <Text style={styles.chartTitle}>7 Hari Terakhir</Text>
                                <SimpleLineChart
                                    data={activityData.values}
                                    labels={activityData.labels}
                                    color={colors.primary.purple}
                                />
                            </GlassCard>
                        </View>

                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>Distribusi Aktivitas</Text>
                            </View>
                            <GlassCard style={styles.chartCard}>
                                <SimpleBarChart
                                    data={activityData.values}
                                    labels={activityData.labels}
                                    color={colors.primary.pink}
                                />
                            </GlassCard>
                        </View>
                    </>
                )}
            </ScrollView>

            {/* Group selection modal */}
            <GroupSelectionModal
                visible={modalVisible}
                groups={safeGroups}
                onClose={handleModalClose}
                onSelectGroup={handleGroupSelect}
                action={modalAction}
            />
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
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: spacing.md,
        paddingBottom: 100,
    },
    heroCard: {
        padding: spacing.md,
        marginHorizontal: spacing.sm,
        marginBottom: spacing.md,
        borderRadius: borderRadius.xl,
        ...shadows.md,
    },
    heroHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginBottom: spacing.xs,
    },
    heroIconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroLabel: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        fontWeight: typography.fontWeights.medium as any,
    },
    heroAmount: {
        fontSize: typography.fontSizes['4xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginVertical: spacing.xs,
    },
    heroStatsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        padding: spacing.sm,
        borderRadius: borderRadius.lg,
        marginTop: spacing.sm,
        overflow: 'hidden',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    heroStatItem: {
        flex: 1,
        alignItems: 'center',
    },
    heroStatValue: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray800,
    },
    heroStatLabel: {
        fontSize: 10,
        color: colors.neutral.gray500,
        marginTop: 2,
    },
    heroStatDivider: {
        width: 1,
        height: 20,
        backgroundColor: colors.neutral.gray300,
    },
    heroFooter: {
        marginTop: spacing.xs,
    },
    quickActions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: spacing.sm,
        marginBottom: spacing.xl,
    },
    section: {
        marginBottom: spacing.xl,
        paddingHorizontal: spacing.sm,
    },
    sectionTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.md,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    groupCard: {
        padding: spacing.md,
        marginBottom: spacing.sm,
    },
    groupHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    groupInfo: {
        flex: 1,
    },
    groupName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        marginBottom: 2,
    },
    groupMembers: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
    },
    progressContainer: {
        marginTop: spacing.xs,
    },
    progressBar: {
        height: 6,
        backgroundColor: colors.neutral.gray200,
        borderRadius: borderRadius.full,
        overflow: 'hidden',
        marginBottom: spacing.xs,
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.primary.purple,
        borderRadius: borderRadius.full,
    },
    progressText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray600,
    },
    emptyCard: {
        padding: spacing.xl,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray600,
        marginTop: spacing.sm,
    },
    emptySubtext: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        textAlign: 'center',
        marginTop: spacing.xs,
    },
    loadingText: {
        marginTop: spacing.md,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray600,
    },
    logoutContainer: {
        marginTop: spacing.xl * 2,
        paddingHorizontal: spacing.xl,
        alignItems: 'center',
    },
    timeoutText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        textAlign: 'center',
        marginBottom: spacing.md,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
    },
    logoutButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
    },
    chartCard: {
        padding: spacing.md,
        marginTop: spacing.sm,
    },
    chartTitle: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray600,
        marginBottom: spacing.xs,
    },
    emptyStateContainer: {
        paddingHorizontal: spacing.sm,
        marginTop: spacing.md,
    },
    emptyStateCard: {
        padding: spacing.xl,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyStateIcon: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.primary.purple + '15',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.md,
        alignSelf: 'center', // Explicitly center in card
    },
    emptyStateTitle: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    emptyStateText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: spacing.xl,
    },
    emptyStateButton: {
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
    },
    emptyStateButtonText: {
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.bold as any,
        fontSize: typography.fontSizes.base,
    },
    greetingContainer: {
        paddingHorizontal: spacing.sm,
        paddingBottom: spacing.md,
        marginTop: spacing.sm,
    },
    greetingText: {
        fontSize: typography.fontSizes.lg,
        color: colors.neutral.gray600,
        fontWeight: typography.fontWeights.medium as any,
    },
    userNameText: {
        fontSize: typography.fontSizes['3xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginTop: -2,
    },
});
