import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Image, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';

import { colors, spacing, typography, borderRadius, shadows, gradients } from '../../constants/theme';
import { profileService } from '../../services/profileService';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../../components/Avatar';
import { ShareUserProfileModal } from '../../components/ShareUserProfileModal';

interface FriendshipState {
    status: 'none' | 'pending_sent' | 'pending_received' | 'friends';
    friendshipId?: string;
}

export default function UserProfilePage() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { user } = useApp();

    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [friendCount, setFriendCount] = useState(0);
    const [friendshipState, setFriendshipState] = useState<FriendshipState>({ status: 'none' });
    const [actionLoading, setActionLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [shareModalVisible, setShareModalVisible] = useState(false);

    const loadProfile = async () => {
        if (!id) {
            setLoading(false);
            return;
        }

        try {
            const data = await profileService.getProfile(id);
            setProfile(data);

            // Get friend count
            const friends = await profileService.getFriends(id);
            setFriendCount(friends.length);
        } catch (error) {
            console.error('Error loading profile:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // Load friendship status separately when user is available
    const loadFriendshipStatus = async () => {
        if (!user || !id || user.id === id) return;

        try {
            const friendship = await profileService.checkFriendshipStatus(user.id, id);
            if (friendship) {
                if (friendship.status === 'accepted') {
                    setFriendshipState({ status: 'friends', friendshipId: friendship.id });
                } else if (friendship.status === 'pending') {
                    if (friendship.requester_id === user.id) {
                        setFriendshipState({ status: 'pending_sent', friendshipId: friendship.id });
                    } else {
                        setFriendshipState({ status: 'pending_received', friendshipId: friendship.id });
                    }
                }
            } else {
                setFriendshipState({ status: 'none' });
            }
        } catch (error) {
            console.error('Error loading friendship status:', error);
        }
    };

    // Load profile once when id changes
    useEffect(() => {
        loadProfile();
    }, [id]);

    // Load friendship status when user becomes available
    useEffect(() => {
        if (user && id) {
            loadFriendshipStatus();
        }
    }, [user, id]);

    useFocusEffect(
        useCallback(() => {
            if (id) {
                loadProfile();
                if (user) {
                    loadFriendshipStatus();
                }
            }
        }, [id])
    );

    const onRefresh = () => {
        setRefreshing(true);
        loadProfile();
    };

    const handleFriendAction = async () => {
        if (!user || !id) return;
        setActionLoading(true);

        try {
            if (friendshipState.status === 'none') {
                // Send friend request
                const result = await profileService.sendFriendRequest(user.id, id);
                if (result === 'ok') {
                    setFriendshipState({ status: 'pending_sent' });
                }
            } else if (friendshipState.status === 'pending_sent') {
                // Cancel friend request
                await profileService.cancelFriendRequest(user.id, id);
                setFriendshipState({ status: 'none' });
            } else if (friendshipState.status === 'pending_received' && friendshipState.friendshipId) {
                // Accept friend request
                await profileService.respondToFriendRequest(friendshipState.friendshipId, 'accepted');
                setFriendshipState({ status: 'friends', friendshipId: friendshipState.friendshipId });
            } else if (friendshipState.status === 'friends' && friendshipState.friendshipId) {
                // Unfriend
                const success = await profileService.removeFriend(friendshipState.friendshipId);
                if (success) {
                    setFriendshipState({ status: 'none' });
                }
            }
        } catch (error) {
            console.error('Error with friend action:', error);
        } finally {
            setActionLoading(false);
        }
    };

    const getFriendButtonText = () => {
        switch (friendshipState.status) {
            case 'friends': return 'Hapus Teman';
            case 'pending_sent': return 'Meminta Berteman';
            case 'pending_received': return 'Terima Pertemanan';
            default: return 'Ajak Berteman';
        }
    };

    const getFriendButtonIcon = (): any => {
        switch (friendshipState.status) {
            case 'friends': return 'person-remove';
            case 'pending_sent': return 'hourglass-outline';
            case 'pending_received': return 'person-add';
            default: return 'person-add-outline';
        }
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary.purple} />
                </View>
            </View>
        );
    }

    if (!profile) {
        return (
            <View style={styles.container}>
                <View style={styles.emptyContainer}>
                    <Ionicons name="person-outline" size={64} color={colors.neutral.gray300} />
                    <Text style={styles.emptyTitle}>Pengguna tidak ditemukan</Text>
                </View>
            </View>
        );
    }

    const isOwnProfile = user?.id === id;

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary.purple]} />}
            >
                {/* Profile Header Card */}
                <LinearGradient colors={gradients.primary} style={styles.profileCard}>
                    <View style={styles.avatarContainer}>
                        {profile.avatar_url ? (
                            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
                        ) : (
                            <View style={styles.avatarFallback}>
                                <Text style={styles.avatarFallbackText}>
                                    {profile.full_name?.charAt(0).toUpperCase() || '?'}
                                </Text>
                            </View>
                        )}
                    </View>

                    <Text style={styles.userName}>{profile.full_name || 'Pengguna'}</Text>
                    <Text style={styles.userHandle}>@{profile.username || 'user'}</Text>

                    {/* Stats */}
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{friendCount}</Text>
                            <Text style={styles.statLabel}>Teman</Text>
                        </View>
                    </View>

                    {/* Friend Action Button (only for other users) */}
                    {!isOwnProfile && (
                        <Pressable
                            style={[
                                styles.friendButton,
                                friendshipState.status === 'friends' && styles.friendButtonDestructive,
                                friendshipState.status === 'pending_sent' && styles.friendButtonPending
                            ]}
                            onPress={handleFriendAction}
                            disabled={actionLoading}
                        >
                            {actionLoading ? (
                                <ActivityIndicator size="small" color={colors.neutral.white} />
                            ) : (
                                <>
                                    <Ionicons name={getFriendButtonIcon()} size={18} color={colors.neutral.white} />
                                    <Text style={styles.friendButtonText}>{getFriendButtonText()}</Text>
                                </>
                            )}
                        </Pressable>
                    )}

                    {isOwnProfile && (
                        <Pressable style={styles.editButton} onPress={() => router.push('/(tabs)/profile')}>
                            <Text style={styles.editButtonText}>Lihat Profil Lengkap</Text>
                        </Pressable>
                    )}

                    {/* Share Button */}
                    <Pressable style={styles.shareButton} onPress={() => setShareModalVisible(true)}>
                        <Ionicons name="share-outline" size={18} color={colors.primary.purpleDark} />
                        <Text style={styles.shareButtonText}>Bagikan Profil</Text>
                    </Pressable>
                </LinearGradient>

                {/* Additional Info */}
                <View style={styles.infoSection}>
                    <Text style={styles.sectionTitle}>Tentang</Text>
                    <View style={styles.infoCard}>
                        {profile.gender && (
                            <View style={styles.infoRow}>
                                <Ionicons name="person-outline" size={20} color={colors.primary.purple} />
                                <Text style={styles.infoText}>{profile.gender}</Text>
                            </View>
                        )}
                        {profile.date_of_birth && (
                            <View style={styles.infoRow}>
                                <Ionicons name="calendar-outline" size={20} color={colors.primary.purple} />
                                <Text style={styles.infoText}>
                                    {new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear()} Tahun
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView>

            <ShareUserProfileModal
                visible={shareModalVisible}
                onClose={() => setShareModalVisible(false)}
                userId={id || ''}
                userName={profile?.full_name || 'Pengguna'}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.gray50,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyTitle: {
        fontSize: typography.fontSizes.lg,
        color: colors.neutral.gray500,
        marginTop: spacing.md,
    },
    scrollContent: {
        paddingBottom: spacing.xl,
    },
    profileCard: {
        margin: spacing.md,
        padding: spacing.xl,
        borderRadius: borderRadius.xl,
        alignItems: 'center',
    },
    avatarContainer: {
        marginBottom: spacing.md,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 3,
        borderColor: colors.neutral.white,
    },
    avatarFallback: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.neutral.white,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: colors.neutral.white,
    },
    avatarFallbackText: {
        fontSize: 40,
        fontWeight: 'bold',
        color: colors.primary.purple,
    },
    userName: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purpleDark,
    },
    userHandle: {
        fontSize: typography.fontSizes.base,
        color: colors.primary.purpleDark,
        opacity: 0.8,
        marginTop: 2,
    },
    statsRow: {
        flexDirection: 'row',
        marginTop: spacing.lg,
        gap: spacing.xl,
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purpleDark,
    },
    statLabel: {
        fontSize: typography.fontSizes.sm,
        color: colors.primary.purpleDark,
        opacity: 0.7,
    },
    friendButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.lg,
        backgroundColor: colors.primary.purple,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.full,
    },
    friendButtonActive: {
        backgroundColor: colors.success,
    },
    friendButtonDestructive: {
        backgroundColor: colors.error,
    },
    friendButtonPending: {
        backgroundColor: colors.neutral.gray400,
    },
    friendButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    editButton: {
        marginTop: spacing.lg,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.full,
        borderWidth: 1,
        borderColor: colors.primary.purpleDark,
    },
    editButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.primary.purpleDark,
    },
    infoSection: {
        padding: spacing.md,
    },
    sectionTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.sm,
    },
    infoCard: {
        backgroundColor: colors.neutral.white,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        ...shadows.sm,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
    },
    infoText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray700,
    },
    shareButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.md,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderRadius: borderRadius.full,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
    },
    shareButtonText: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.primary.purpleDark,
    },
});
