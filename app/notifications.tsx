import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, RefreshControl, ScrollView, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import { formatCurrency } from '../utils/currency';
import { useApp } from '../context/AppContext';
import { notificationService, NotificationItem, NotificationType } from '../services/notificationService';
import { groupService } from '../services/groupService';
import { profileService } from '../services/profileService';
import Ionicons from '@expo/vector-icons/Ionicons';

type FilterType = 'all' | 'actionable' | 'social' | 'group' | 'money';
type DateRangeType = 'all' | 'week' | 'month';
type SortOrderType = 'desc' | 'asc';

const filterOptions: { key: FilterType; label: string; icon: any }[] = [
    { key: 'all', label: 'Semua', icon: 'apps-outline' },
    { key: 'actionable', label: 'Perlu Aksi', icon: 'alert-circle-outline' },
    { key: 'social', label: 'Pertemanan', icon: 'people-outline' },
    { key: 'group', label: 'Grup', icon: 'people-circle-outline' },
    { key: 'money', label: 'Keuangan', icon: 'cash-outline' },
];

const dateRangeOptions: { key: DateRangeType; label: string }[] = [
    { key: 'all', label: 'Semua Waktu' },
    { key: 'week', label: '7 Hari' },
    { key: 'month', label: '30 Hari' },
];

// Categorize notification types
const socialTypes: NotificationType[] = ['friend_request', 'friend_request_accepted', 'friend_request_rejected'];
const groupTypes: NotificationType[] = ['pending_invitation', 'pending_join_request', 'member_joined', 'group_joined'];
const moneyTypes: NotificationType[] = ['pending_verification', 'pending_withdrawal_confirm', 'contribution_approved', 'contribution_rejected', 'withdrawal_completed', 'group_target_reached'];

// Types that show accept/reject buttons
const actionButtonTypes: NotificationType[] = ['pending_invitation', 'pending_join_request', 'friend_request'];

export default function NotificationsPage() {
    const router = useRouter();
    const { user } = useApp();
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState<FilterType>('all');
    const [dateRange, setDateRange] = useState<DateRangeType>('all');
    const [sortOrder, setSortOrder] = useState<SortOrderType>('desc');
    const [processingId, setProcessingId] = useState<string | null>(null);

    const loadNotifications = async () => {
        if (!user) return;
        try {
            const data = await notificationService.getUserNotifications(user.id);
            setNotifications(data);
        } catch (error) {
            console.error('Error loading notifications:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (user) loadNotifications();
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            if (user) loadNotifications();
        }, [user])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadNotifications();
    };

    // Handle accept action
    const handleAccept = async (item: NotificationItem) => {
        setProcessingId(item.id);
        try {
            let success = false;

            if (item.type === 'pending_invitation') {
                // Accept group invitation
                success = await groupService.respondToGroupRequest(item.id, 'approved');
            } else if (item.type === 'pending_join_request') {
                // Approve join request (admin action)
                success = await groupService.respondToGroupRequest(item.id, 'approved');
            } else if (item.type === 'friend_request') {
                // Accept friend request
                success = await profileService.respondToFriendRequest(item.id, 'accepted');
            }

            if (success) {
                // Remove from list
                setNotifications(prev => prev.filter(n => n.id !== item.id));
                Alert.alert('Berhasil', 'Permintaan diterima!');
            } else {
                Alert.alert('Gagal', 'Terjadi kesalahan');
            }
        } catch (error) {
            console.error('Error accepting:', error);
            Alert.alert('Gagal', 'Terjadi kesalahan');
        } finally {
            setProcessingId(null);
        }
    };

    // Handle reject action
    const handleReject = async (item: NotificationItem) => {
        setProcessingId(item.id);
        try {
            let success = false;

            if (item.type === 'pending_invitation') {
                // Reject group invitation
                success = await groupService.respondToGroupRequest(item.id, 'rejected');
            } else if (item.type === 'pending_join_request') {
                // Reject join request (admin action)
                success = await groupService.respondToGroupRequest(item.id, 'rejected');
            } else if (item.type === 'friend_request') {
                // Reject friend request
                success = await profileService.respondToFriendRequest(item.id, 'rejected');
            }

            if (success) {
                // Remove from list
                setNotifications(prev => prev.filter(n => n.id !== item.id));
                Alert.alert('Berhasil', 'Permintaan ditolak');
            } else {
                Alert.alert('Gagal', 'Terjadi kesalahan');
            }
        } catch (error) {
            console.error('Error rejecting:', error);
            Alert.alert('Gagal', 'Terjadi kesalahan');
        } finally {
            setProcessingId(null);
        }
    };

    const processedNotifications = useMemo(() => {
        let result = notifications;

        // Filter by category
        if (filter === 'actionable') {
            result = result.filter(n => n.isActionable);
        } else if (filter === 'social') {
            result = result.filter(n => socialTypes.includes(n.type));
        } else if (filter === 'group') {
            result = result.filter(n => groupTypes.includes(n.type));
        } else if (filter === 'money') {
            result = result.filter(n => moneyTypes.includes(n.type));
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
            result = result.filter(n => new Date(n.createdAt) >= cutoff);
        }

        // Sort
        result = [...result].sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();
            return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
        });

        return result;
    }, [notifications, filter, dateRange, sortOrder]);

    const getIcon = (type: NotificationType): any => {
        switch (type) {
            case 'pending_verification': return 'checkmark-circle-outline';
            case 'pending_invitation': return 'mail-outline';
            case 'pending_join_request': return 'person-add-outline';
            case 'pending_withdrawal_confirm': return 'cash-outline';
            case 'friend_request': return 'person-add-outline';
            case 'friend_request_accepted': return 'heart-outline';
            case 'friend_request_rejected': return 'heart-dislike-outline';
            case 'contribution_approved': return 'checkmark-done-outline';
            case 'contribution_rejected': return 'close-circle-outline';
            case 'member_joined': return 'people-outline';
            case 'group_joined': return 'checkmark-circle-outline';
            case 'withdrawal_completed': return 'wallet-outline';
            case 'group_target_reached': return 'trophy-outline';
            default: return 'notifications-outline';
        }
    };

    const getIconColor = (type: NotificationType): string => {
        switch (type) {
            case 'friend_request_accepted':
            case 'contribution_approved':
            case 'withdrawal_completed':
            case 'group_target_reached':
            case 'member_joined':
            case 'group_joined':
                return colors.success;
            case 'friend_request_rejected':
            case 'contribution_rejected':
                return colors.error;
            default:
                return colors.primary.purple;
        }
    };

    const getTitle = (type: NotificationType): string => {
        switch (type) {
            case 'pending_verification': return 'Verifikasi Bukti Transfer';
            case 'pending_invitation': return 'Undangan Bergabung';
            case 'pending_join_request': return 'Permintaan Bergabung';
            case 'pending_withdrawal_confirm': return 'Konfirmasi Pencairan';
            case 'friend_request': return 'Permintaan Pertemanan';
            case 'friend_request_accepted': return 'Pertemanan Diterima';
            case 'friend_request_rejected': return 'Pertemanan Ditolak';
            case 'contribution_approved': return 'Tabungan Diverifikasi';
            case 'contribution_rejected': return 'Tabungan Ditolak';
            case 'member_joined': return 'Anggota Baru';
            case 'group_joined': return 'Berhasil Bergabung';
            case 'withdrawal_completed': return 'Pencairan Selesai';
            case 'group_target_reached': return 'Target Tercapai! 🎉';
            default: return 'Notifikasi';
        }
    };

    const getMessage = (item: NotificationItem): string => {
        switch (item.type) {
            case 'pending_join_request':
                return `${item.userName} ingin bergabung`;
            case 'pending_invitation':
                return `Undangan dari ${item.userName}`;
            case 'pending_verification':
                return `${item.userName} • ${formatCurrency(item.amount || 0)}`;
            case 'pending_withdrawal_confirm':
                return `Cairkan ${formatCurrency(item.amount || 0)}`;
            case 'friend_request':
                return `${item.userName} ingin berteman`;
            case 'friend_request_accepted':
                return `${item.userName} menerima permintaan`;
            case 'friend_request_rejected':
                return `${item.userName} menolak permintaan`;
            case 'contribution_approved':
                return `${formatCurrency(item.amount || 0)} telah diverifikasi`;
            case 'contribution_rejected':
                return `${formatCurrency(item.amount || 0)} ditolak admin`;
            case 'member_joined':
                return `${item.userName} bergabung ke grup`;
            case 'group_joined':
                return `Anda telah bergabung ke grup ${item.groupName}`;
            case 'withdrawal_completed':
                return `${formatCurrency(item.amount || 0)} telah diterima`;
            case 'group_target_reached':
                return `Target tabungan tercapai!`;
            default:
                return '';
        }
    };

    const handlePress = (item: NotificationItem) => {
        // Don't navigate if this type has action buttons
        if (actionButtonTypes.includes(item.type)) {
            return;
        }

        switch (item.type) {
            case 'pending_verification':
                router.push(`/verify-contribution/${item.id}`);
                break;
            case 'pending_withdrawal_confirm':
            case 'contribution_approved':
            case 'contribution_rejected':
            case 'withdrawal_completed':
            case 'member_joined':
            case 'group_joined':
            case 'group_target_reached':
                if (item.groupId) {
                    router.push(`/group/${item.groupId}`);
                }
                break;
            case 'friend_request_accepted':
            case 'friend_request_rejected':
                router.push(`/user/${item.userId}`);
                break;
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor(diff / (1000 * 60));

        if (minutes < 60) return `${minutes} menit lalu`;
        if (hours < 24) return `${hours} jam lalu`;
        if (days < 7) return `${days} hari lalu`;
        return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    };

    const renderNotificationCard = ({ item }: { item: NotificationItem }) => {
        const showActionButtons = actionButtonTypes.includes(item.type);
        const isProcessing = processingId === item.id;

        return (
            <Pressable
                style={styles.notificationItem}
                onPress={() => handlePress(item)}
                disabled={showActionButtons}
            >
                <View style={[styles.iconContainer, { backgroundColor: getIconColor(item.type) + '20' }]}>
                    <Ionicons name={getIcon(item.type)} size={24} color={getIconColor(item.type)} />
                </View>
                <View style={styles.notificationContent}>
                    <View style={styles.titleRow}>
                        <Text style={styles.notificationTitle} numberOfLines={1}>{getTitle(item.type)}</Text>
                        {item.isActionable && !showActionButtons && (
                            <View style={styles.actionBadge}>
                                <Text style={styles.actionBadgeText}>Aksi</Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.notificationMessage} numberOfLines={1}>
                        {getMessage(item)}
                    </Text>
                    <Text style={styles.notificationGroup}>
                        {item.groupName ? `${item.groupName} • ` : ''}{formatDate(item.createdAt)}
                    </Text>

                    {/* Action Buttons */}
                    {showActionButtons && (
                        <View style={styles.actionButtonsRow}>
                            <Pressable
                                style={[styles.rejectButton, isProcessing && styles.buttonDisabled]}
                                onPress={() => handleReject(item)}
                                disabled={isProcessing}
                            >
                                <Ionicons name="close" size={16} color={colors.error} />
                                <Text style={styles.rejectButtonText}>Tolak</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.acceptButton, isProcessing && styles.buttonDisabled]}
                                onPress={() => handleAccept(item)}
                                disabled={isProcessing}
                            >
                                {isProcessing ? (
                                    <ActivityIndicator size="small" color={colors.neutral.white} />
                                ) : (
                                    <>
                                        <Ionicons name="checkmark" size={16} color={colors.neutral.white} />
                                        <Text style={styles.acceptButtonText}>Terima</Text>
                                    </>
                                )}
                            </Pressable>
                        </View>
                    )}
                </View>
                {!showActionButtons && (
                    <View style={styles.badge}>
                        <Ionicons name="chevron-forward" size={20} color={colors.primary.purple} />
                    </View>
                )}
            </Pressable>
        );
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

            {processedNotifications.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="notifications-off-outline" size={64} color={colors.neutral.gray300} />
                    <Text style={styles.emptyTitle}>Tidak ada notifikasi</Text>
                    <Text style={styles.emptyMessage}>Semua sudah terselesaikan atau tidak ada yang cocok dengan filter 🎉</Text>
                </View>
            ) : (
                <FlatList
                    data={processedNotifications}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary.purple]} />}
                    renderItem={renderNotificationCard}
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
    listContent: {
        padding: spacing.md,
    },
    notificationItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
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
    },
    notificationContent: {
        flex: 1,
        marginLeft: spacing.md,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    notificationTitle: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        flex: 1,
    },
    actionBadge: {
        backgroundColor: colors.primary.purple,
        paddingHorizontal: spacing.xs,
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
    },
    actionBadgeText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.bold as any,
    },
    notificationMessage: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        marginTop: 2,
    },
    notificationGroup: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray400,
        marginTop: 2,
    },
    badge: {
        padding: spacing.xs,
    },
    actionButtonsRow: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginTop: spacing.sm,
    },
    acceptButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        backgroundColor: colors.success,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        borderRadius: borderRadius.md,
    },
    acceptButtonText: {
        color: colors.neutral.white,
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
    },
    rejectButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        backgroundColor: colors.neutral.white,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        borderRadius: borderRadius.md,
        borderWidth: 1,
        borderColor: colors.error,
    },
    rejectButtonText: {
        color: colors.error,
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl,
    },
    emptyTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginTop: spacing.md,
    },
    emptyMessage: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        marginTop: spacing.xs,
        textAlign: 'center',
    },
});
