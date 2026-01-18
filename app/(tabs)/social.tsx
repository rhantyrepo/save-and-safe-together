import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, ActivityIndicator } from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    Easing,
    interpolate,
} from 'react-native-reanimated';

import { GlassCard } from '../../components/GlassCard';
import { colors, spacing, typography, borderRadius, shadows } from '../../constants/theme';
import { useApp } from '../../context/AppContext';
import { LinearGradient } from 'expo-linear-gradient';
import { GroupCard } from '../../components/GroupCard';
import { CustomAlertModal } from '../../components/CustomAlertModal';
import { Avatar } from '../../components/Avatar';
import { profileService } from '../../services/profileService';
import { groupService } from '../../services/groupService';
import { supabase } from '../../lib/supabase';

type MainTab = 'groups' | 'friends';
type SubTab = 'list' | 'requests';

export default function SocialPage() {
    const router = useRouter();
    const { groups, loadGroups, friendRequestCount, loadFriendRequestCount } = useApp();

    useFocusEffect(
        useCallback(() => {
            loadGroups();
        }, [])
    );
    const [mainTab, setMainTab] = useState<MainTab>('groups');
    const [subTab, setSubTab] = useState<SubTab>('list');
    const [searchQuery, setSearchQuery] = useState('');
    const [alertConfig, setAlertConfig] = useState<{ visible: boolean; title: string; message: string; type: 'default' | 'destructive' | 'success' }>({
        visible: false, title: '', message: '', type: 'default'
    });

    const showSocialAlert = (title: string, message: string, type: 'default' | 'destructive' | 'success' = 'default') => {
        setAlertConfig({ visible: true, title, message, type });
    };

    const hideSocialAlert = () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    };

    // Animation for tab transitions
    const contentProgress = useSharedValue(1);
    const prevTabRef = React.useRef(`${mainTab}-${subTab}`);

    // Main tab pill animation
    const mainTabIndex = mainTab === 'groups' ? 0 : 1;
    const mainPillPosition = useSharedValue(0);
    const [mainContainerWidth, setMainContainerWidth] = useState(0);

    // Sub tab pill animation
    const subTabIndex = subTab === 'list' ? 0 : 1;
    const subPillPosition = useSharedValue(0);
    const [subContainerWidth, setSubContainerWidth] = useState(0);

    useEffect(() => {
        const currentTab = `${mainTab}-${subTab}`;
        if (prevTabRef.current !== currentTab) {
            // Animate content
            contentProgress.value = 0;
            contentProgress.value = withTiming(1, {
                duration: 380,
                easing: Easing.bezier(0.4, 0, 0.2, 1),
            });
            prevTabRef.current = currentTab;
        }
    }, [mainTab, subTab]);

    const handleMainTabChange = (newMainTab: MainTab) => {
        if (newMainTab === mainTab) return;

        const targetValue = newMainTab === 'groups' ? 0 : 1;
        mainPillPosition.value = withTiming(targetValue, {
            duration: 300,
            easing: Easing.out(Easing.cubic)
        });

        // Reset subtab pill position when switching main tabs
        subPillPosition.value = 0;
        setMainTab(newMainTab);
        setSubTab('list');
    };

    const handleSubTabChange = (newSubTab: SubTab) => {
        if (newSubTab === subTab) return;

        const targetValue = newSubTab === 'list' ? 0 : 1;
        subPillPosition.value = withTiming(targetValue, {
            duration: 300,
            easing: Easing.out(Easing.cubic)
        });

        setSubTab(newSubTab);
    };

    const mainPillAnimatedStyle = useAnimatedStyle(() => {
        // Adjust width calculation for pill shape padding
        // Container has spacing.xs padding
        const containerInnerWidth = mainContainerWidth - (spacing.xs * 2);
        const width = containerInnerWidth / 2;
        return {
            width: width,
            height: '100%',
            transform: [{ translateX: mainPillPosition.value * width }]
        };
    });

    const subPillAnimatedStyle = useAnimatedStyle(() => {
        // Container has spacing.xs padding
        const containerInnerWidth = subContainerWidth - (spacing.xs * 2);
        const width = containerInnerWidth / 2;
        return {
            width: width,
            height: '100%',
            transform: [{ translateX: subPillPosition.value * width }]
        };
    });

    const animatedContentStyle = useAnimatedStyle(() => {
        const opacity = interpolate(
            contentProgress.value,
            [0, 0.5, 1],
            [0.5, 0.9, 1]
        );

        const translateY = interpolate(
            contentProgress.value,
            [0, 1],
            [10, 0]
        );

        return {
            opacity,
            transform: [{ translateY }],
        };
    });

    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [friends, setFriends] = useState<any[]>([]);
    const [friendRequests, setFriendRequests] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isLoadingFriends, setIsLoadingFriends] = useState(false);

    // Filtered groups based on search
    const filteredGroups = groups?.filter(g =>
        g.title.toLowerCase().includes(searchQuery.toLowerCase())
    ) || [];

    // Search users effect
    useEffect(() => {
        const searchUsers = async () => {
            if (mainTab === 'friends' && searchQuery.length >= 2) {
                setIsSearching(true);
                const { data: { user } } = await supabase.auth.getUser();

                if (user) {
                    // Parallel fetch: Search results + My Friendships
                    const [searchResults, myFriendships] = await Promise.all([
                        profileService.searchUsers(searchQuery, user.id),
                        profileService.getAllFriendships(user.id)
                    ]);

                    // Map status in memory
                    const resultsWithStatus = searchResults.map((profile: any) => {
                        // Find friendship where I am requester or receiver, and other is profile.id
                        const friendship = myFriendships.find((f: any) =>
                            (f.requester_id === user.id && f.receiver_id === profile.id) ||
                            (f.requester_id === profile.id && f.receiver_id === user.id)
                        );

                        let status = 'none';
                        if (friendship) {
                            if (friendship.status === 'accepted') {
                                status = 'accepted';
                            } else if (friendship.status === 'pending') {
                                status = friendship.requester_id === user.id ? 'pending_sent' : 'pending_received';
                            }
                        }

                        return { ...profile, friendshipStatus: status };
                    });

                    setSearchResults(resultsWithStatus);
                }
                setIsSearching(false);
            } else {
                setSearchResults([]);
            }
        };

        const timeoutId = setTimeout(searchUsers, 500);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, mainTab]);

    // Fetch friend requests when tab changes
    useEffect(() => {
        const fetchRequests = async () => {
            if (mainTab === 'friends' && subTab === 'requests') {
                const { data: { user } } = await supabase.auth.getUser();

                if (user) {
                    const requests = await profileService.getFriendRequests(user.id);
                    setFriendRequests(requests);
                }
            }
        };
        fetchRequests();
    }, [mainTab, subTab]);

    // Fetch friends when tab changes
    useEffect(() => {
        const fetchFriends = async () => {
            if (mainTab === 'friends' && subTab === 'list' && !searchQuery) {
                setIsLoadingFriends(true);
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    const myFriends = await profileService.getFriends(user.id);
                    setFriends(myFriends);
                }
                setIsLoadingFriends(false);
            }
        };
        fetchFriends();
    }, [mainTab, subTab, searchQuery]);

    const [groupRequests, setGroupRequests] = useState<any[]>([]);
    const [isInviteModalVisible, setIsInviteModalVisible] = useState(false);
    const [selectedFriendForInvite, setSelectedFriendForInvite] = useState<any>(null);

    // Fetch group requests when tab changes
    useEffect(() => {
        const fetchGroupRequests = async () => {
            if (mainTab === 'groups' && subTab === 'requests') {
                const { groupService } = await import('../../services/groupService');
                const { data: { user } } = await import('../../lib/supabase').then(m => m.supabase.auth.getUser());

                if (user) {
                    const actions = await groupService.getGroupActions(user.id);
                    setGroupRequests(actions);
                }
            }
        };
        fetchGroupRequests();
    }, [mainTab, subTab]);



    const handleAddFriend = async (targetUserId: string) => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const result = await profileService.sendFriendRequest(user.id, targetUserId);
        if (result === 'ok') {
            // Update local state to show pending
            setSearchResults(prev => prev.map(p =>
                p.id === targetUserId ? { ...p, friendshipStatus: 'pending_sent' } : p
            ));
        }
    };

    const handleCancelRequest = async (targetUserId: string) => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const success = await profileService.cancelFriendRequest(user.id, targetUserId);
        if (success) {
            setSearchResults(prev => prev.map(p =>
                p.id === targetUserId ? { ...p, friendshipStatus: 'none' } : p
            ));
        }
    };

    const handleInviteToGroup = async (groupId: string) => {
        if (!selectedFriendForInvite) return;

        const success = await groupService.requestJoinGroup(groupId, selectedFriendForInvite.id, 'invited');

        if (success) {
            showSocialAlert('Sukses', `Undangan dikirim ke ${selectedFriendForInvite.full_name}`, 'success');
            setIsInviteModalVisible(false);
            setSelectedFriendForInvite(null);
        } else {
            showSocialAlert('Gagal', 'Terjadi kesalahan saat mengirim undangan.', 'destructive');
        }
    };

    const myAdminGroups = groups?.filter(g => g.isAdmin) || [];

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#E9D5FF', '#FBCFE8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />

            {/* Search Bar with Scan QR */}
            <View style={styles.searchContainer}>
                <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                <View style={styles.searchInputWrapper}>
                    <Ionicons name="search" size={20} color={colors.neutral.gray400} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder={mainTab === 'groups' ? "Cari grup..." : "Cari teman..."}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholderTextColor={colors.neutral.gray400}
                    />
                    {searchQuery.length > 0 && (
                        <Pressable onPress={() => setSearchQuery('')}>
                            <Ionicons name="close-circle" size={20} color={colors.neutral.gray400} />
                        </Pressable>
                    )}
                </View>
                <Pressable
                    style={styles.scanButton}
                    onPress={() => router.push('/scan-qr')}
                >
                    <Ionicons name="barcode-outline" size={24} color={colors.primary.purple} />
                </Pressable>
            </View>

            {/* Combined Tabs Container */}
            <View style={styles.tabsContainer}>
                <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                {/* Main tabs row with animated pill */}
                <LinearGradient
                    colors={['rgba(255, 182, 217, 0.55)', 'rgba(192, 132, 252, 0.4)', 'rgba(255, 182, 217, 0.6)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.mainTabsRow}
                    onLayout={(e) => setMainContainerWidth(e.nativeEvent.layout.width)}
                >
                    <Animated.View style={[styles.slidingPill, styles.mainSlidingPill, mainPillAnimatedStyle]} />
                    <Pressable
                        style={styles.mainTab}
                        onPress={() => handleMainTabChange('groups')}
                    >
                        <Text style={[styles.mainTabText, mainTab === 'groups' && styles.mainTabTextActive]}>
                            Grup
                        </Text>
                    </Pressable>
                    <Pressable
                        style={styles.mainTab}
                        onPress={() => handleMainTabChange('friends')}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={[styles.mainTabText, mainTab === 'friends' && styles.mainTabTextActive]}>
                                Teman
                            </Text>
                            {friendRequestCount > 0 && <View style={styles.badgeSmall} />}
                        </View>
                    </Pressable>
                </LinearGradient>

                {/* Sub tabs row - Only show if NOT searching friends */}
                {!(mainTab === 'friends' && searchQuery.length > 0) && (
                    <LinearGradient
                        colors={['rgba(255, 182, 217, 0.55)', 'rgba(192, 132, 252, 0.4)', 'rgba(255, 182, 217, 0.6)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.subTabsRow}
                        onLayout={(e) => setSubContainerWidth(e.nativeEvent.layout.width)}
                    >
                        <Animated.View style={[styles.slidingPill, subPillAnimatedStyle]} />
                        <Pressable
                            style={styles.subTab}
                            onPress={() => handleSubTabChange('list')}
                        >
                            <Text style={[styles.subTabText, subTab === 'list' && styles.subTabTextActive]}>
                                Daftar
                            </Text>
                        </Pressable>
                        <Pressable
                            style={styles.subTab}
                            onPress={() => handleSubTabChange('requests')}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                                <Text style={[styles.subTabText, subTab === 'requests' && styles.subTabTextActive]}>
                                    Permintaan
                                </Text>
                                {mainTab === 'friends' && friendRequestCount > 0 && (
                                    <View style={styles.badgeContainer}>
                                        <Text style={styles.badgeText}>{friendRequestCount}</Text>
                                    </View>
                                )}
                            </View>
                        </Pressable>
                    </LinearGradient>
                )}
            </View>

            {/* Content with Animation */}
            <Animated.View style={[styles.content, animatedContentStyle]}>

                {/* --- GROUPS TAB --- */}
                {mainTab === 'groups' && subTab === 'list' && (
                    filteredGroups.length > 0 ? (
                        filteredGroups.map((group: any) => (
                            <GroupCard
                                key={group.id}
                                group={group}
                                onPress={() => router.push(`/group/${group.id}`)}
                            />
                        ))
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="people-outline" size={64} color={colors.neutral.gray300} />
                            <Text style={styles.emptyTitle}>
                                {searchQuery ? 'Grup tidak ditemukan' : 'Belum ada grup'}
                            </Text>
                            <Text style={styles.emptyMessage}>
                                {searchQuery
                                    ? `Tidak ada grup yang cocok dengan "${searchQuery}"`
                                    : 'Ayo buat grup dan mulai menabung bersama!'}
                            </Text>
                            {!searchQuery && (
                                <View style={styles.emptyActions}>
                                    <Pressable
                                        style={styles.primaryButton}
                                        onPress={() => router.push('/create-group')}
                                    >
                                        <Text style={styles.primaryButtonText}>Buat Grup</Text>
                                    </Pressable>
                                </View>
                            )}
                        </View>
                    )
                )}

                {mainTab === 'groups' && subTab === 'requests' && (
                    groupRequests.length > 0 ? (
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={styles.sectionTitle}>Permintaan Masuk ({groupRequests.length})</Text>
                            {groupRequests.map((req) => (
                                <View key={req.id} style={styles.friendCard}>
                                    <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                                    <View style={styles.friendInfo}>
                                        <Avatar
                                            avatarUrl={req.type === 'admin_request' ? req.user?.avatar_url : null}
                                            name={req.type === 'admin_request' ? req.user?.full_name : req.groupTitle}
                                            size={50}
                                        />
                                        <View>
                                            <Text style={styles.friendName}>
                                                {req.type === 'admin_request' ? req.user?.full_name : req.groupTitle}
                                            </Text>
                                            <Text style={styles.friendStatus}>
                                                {req.type === 'admin_request'
                                                    ? `Ingin bergabung ke: ${req.groupTitle}`
                                                    : `Diundang oleh: ${req.adminName || 'Admin'}`}
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={{ flexDirection: 'row', gap: 8 }}>
                                        <Pressable
                                            style={[styles.addButton, { backgroundColor: colors.primary.purple }]}
                                            onPress={async () => {
                                                const success = await groupService.respondToGroupRequest(req.id, 'approved');
                                                if (success) {
                                                    showSocialAlert('Sukses', req.type === 'admin_request' ? 'Anggota diterima!' : 'Anda telah bergabung!', 'success');
                                                    setGroupRequests(prev => prev.filter(r => r.id !== req.id));
                                                    // Refresh global groups list
                                                    loadGroups();
                                                }
                                            }}
                                        >
                                            <Text style={styles.addButtonText}>{req.type === 'admin_request' ? 'Terima' : 'Gabung'}</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.addButton, { backgroundColor: colors.neutral.gray200 }]}
                                            onPress={async () => {
                                                await groupService.respondToGroupRequest(req.id, 'rejected');
                                                setGroupRequests(prev => prev.filter(r => r.id !== req.id));
                                            }}
                                        >
                                            <Text style={[styles.addButtonText, { color: colors.neutral.gray700 }]}>Tolak</Text>
                                        </Pressable>
                                    </View>
                                </View>
                            ))}
                        </ScrollView>
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="mail-outline" size={64} color={colors.neutral.gray300} />
                            <Text style={styles.emptyTitle}>Tidak ada permintaan</Text>
                            <Text style={styles.emptyMessage}>
                                Permintaan untuk bergabung grup akan muncul di sini
                            </Text>
                        </View>
                    )
                )}

                {/* --- FRIENDS TAB - SEARCH MODE --- */}
                {mainTab === 'friends' && searchQuery.length > 0 && (
                    <View>
                        <Text style={styles.sectionTitle}>Hasil Pencarian</Text>
                        {searchResults.length > 0 ? (
                            searchResults.map((user) => (
                                <View key={user.id} style={styles.friendCard}>
                                    <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                                    <Pressable style={styles.friendInfo} onPress={() => router.push(`/user/${user.id}`)}>
                                        <Avatar
                                            avatarUrl={user.avatar_url}
                                            name={user.full_name}
                                            size={50}
                                        />
                                        <View>
                                            <Text style={styles.friendName}>{user.full_name}</Text>
                                            <Text style={styles.friendHandle}>@{user.username || 'user'}</Text>
                                        </View>
                                    </Pressable>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        {user.friendshipStatus === 'accepted' && (
                                            <Pressable
                                                style={[styles.iconButton, { backgroundColor: colors.primary.pinkLight }]}
                                                onPress={() => {
                                                    setSelectedFriendForInvite(user);
                                                    setIsInviteModalVisible(true);
                                                }}
                                            >
                                                <Ionicons name="share-outline" size={18} color={colors.primary.purple} />
                                            </Pressable>
                                        )}

                                        {user.friendshipStatus === 'none' ? (
                                            <Pressable
                                                style={styles.iconButton}
                                                onPress={() => handleAddFriend(user.id)}
                                            >
                                                <Ionicons name="person-add" size={18} color="white" />
                                            </Pressable>
                                        ) : user.friendshipStatus === 'pending_sent' ? (
                                            <Pressable
                                                style={[styles.iconButton, { backgroundColor: colors.neutral.gray200 }]}
                                                onPress={() => handleCancelRequest(user.id)}
                                            >
                                                <Ionicons name="close-circle" size={18} color={colors.neutral.gray700} />
                                            </Pressable>
                                        ) : (
                                            <View style={[styles.statusIconBadge,
                                            user.friendshipStatus === 'accepted' ? styles.statusAccepted : styles.statusPending
                                            ]}>
                                                <Ionicons
                                                    name={user.friendshipStatus === 'accepted' ? "checkmark-circle" : "time"}
                                                    size={18}
                                                    color={user.friendshipStatus === 'accepted' ? colors.success : colors.warning}
                                                />
                                            </View>
                                        )}
                                    </View>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.noResultText}>Tidak ditemukan pengguna dengan nama tersebut.</Text>
                        )}
                    </View>
                )}

                {mainTab === 'friends' && !searchQuery && subTab === 'list' && (
                    (isLoadingFriends && friends.length === 0) ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={colors.primary.purple} />
                        </View>
                    ) : friends.length > 0 ? (
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={styles.sectionTitle}>Teman Saya ({friends.length})</Text>
                            {friends.map((friend) => (
                                <View key={friend.friendship_id} style={styles.friendCard}>
                                    <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                                    <Pressable style={styles.friendInfo} onPress={() => router.push(`/user/${friend.id}`)}>
                                        <Avatar
                                            avatarUrl={friend.avatar_url}
                                            name={friend.full_name}
                                            size={50}
                                        />
                                        <View>
                                            <Text style={styles.friendName}>{friend.full_name}</Text>
                                            <Text style={styles.friendHandle}>@{friend.username || 'user'}</Text>
                                        </View>
                                    </Pressable>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Pressable
                                            style={[styles.iconButton, { backgroundColor: colors.primary.pinkLight }]}
                                            onPress={() => {
                                                setSelectedFriendForInvite(friend);
                                                setIsInviteModalVisible(true);
                                            }}
                                        >
                                            <Ionicons name="share-outline" size={18} color={colors.primary.purple} />
                                        </Pressable>
                                        <Pressable
                                            style={[styles.iconButton, { backgroundColor: colors.error }]}
                                            onPress={async () => {
                                                const success = await profileService.removeFriend(friend.friendship_id);
                                                if (success) {
                                                    setFriends(prev => prev.filter(f => f.friendship_id !== friend.friendship_id));
                                                    showSocialAlert('Berhasil', `${friend.full_name} dihapus dari daftar teman`, 'success');
                                                }
                                            }}
                                        >
                                            <Ionicons name="person-remove" size={18} color={colors.neutral.white} />
                                        </Pressable>
                                    </View>
                                </View>
                            ))}
                        </ScrollView>
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="people-outline" size={64} color={colors.neutral.gray300} />
                            <Text style={styles.emptyTitle}>Belum Ada Teman</Text>
                            <Text style={styles.emptyMessage}>
                                Cari teman baru menggunakan kolom pencarian di atas untuk mulai berteman.
                            </Text>
                        </View>
                    )
                )}

                {mainTab === 'friends' && subTab === 'requests' && !searchQuery && (
                    friendRequests.length > 0 ? (
                        <View>
                            <Text style={styles.sectionTitle}>Permintaan Pertemanan</Text>
                            {friendRequests.map((req) => (
                                <View key={req.friendship_id} style={styles.friendCard}>
                                    <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                                    <Pressable style={styles.friendInfo} onPress={() => router.push(`/user/${req.id}`)}>
                                        <Avatar
                                            avatarUrl={req.avatar_url}
                                            name={req.full_name}
                                            size={50}
                                        />
                                        <View>
                                            <Text style={styles.friendName}>{req.full_name}</Text>
                                            <Text style={styles.friendStatus}>Ingin berteman</Text>
                                        </View>
                                    </Pressable>
                                    <View style={{ flexDirection: 'row', gap: 8 }}>
                                        <Pressable
                                            style={[styles.addButton, { backgroundColor: colors.primary.purple }]}
                                            onPress={async () => {
                                                const success = await profileService.respondToFriendRequest(req.friendship_id, 'accepted');
                                                if (success) {
                                                    showSocialAlert('Sukses', 'Pertemanan diterima!', 'success');
                                                    setFriendRequests(prev => prev.filter(r => r.friendship_id !== req.friendship_id));
                                                    loadFriendRequestCount(); // Sync global badge
                                                    // Optional: refresh friend list if we're clever, but simple is ok for now
                                                }
                                            }}
                                        >
                                            <Text style={styles.addButtonText}>Terima</Text>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.addButton, { backgroundColor: colors.neutral.gray200 }]}
                                            onPress={async () => {
                                                await profileService.respondToFriendRequest(req.friendship_id, 'rejected');
                                                setFriendRequests(prev => prev.filter(r => r.friendship_id !== req.friendship_id));
                                                loadFriendRequestCount(); // Sync global badge
                                            }}
                                        >
                                            <Text style={[styles.addButtonText, { color: colors.neutral.gray700 }]}>Tolak</Text>
                                        </Pressable>
                                    </View>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.emptyState}>
                            <Ionicons name="person-add-outline" size={64} color={colors.neutral.gray300} />
                            <Text style={styles.emptyTitle}>Tidak ada permintaan</Text>
                            <Text style={styles.emptyMessage}>
                                Permintaan pertemanan akan muncul di sini
                            </Text>
                        </View>
                    )
                )}
            </Animated.View>

            {/* Invite to Group Modal */}
            <Modal
                visible={isInviteModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setIsInviteModalVisible(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setIsInviteModalVisible(false)}
                >
                    <GlassCard style={styles.inviteModal}>
                        <Text style={styles.modalTitle}>Undang ke Grup</Text>
                        <Text style={styles.modalSubtitle}>
                            Pilih grup untuk mengundang {selectedFriendForInvite?.full_name}
                        </Text>

                        <ScrollView style={styles.groupInviteList} showsVerticalScrollIndicator={false}>
                            {myAdminGroups.length > 0 ? (
                                myAdminGroups.map(group => (
                                    <Pressable
                                        key={group.id}
                                        style={styles.groupInviteItem}
                                        onPress={() => handleInviteToGroup(group.id)}
                                    >
                                        <View>
                                            <Text style={styles.groupInviteTitle}>{group.title}</Text>
                                            <Text style={styles.groupInviteInfo}>{group.memberCount} Anggota</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color={colors.neutral.gray400} />
                                    </Pressable>
                                ))
                            ) : (
                                <Text style={styles.noAdminGroupsText}>
                                    Anda belum mengelola grup apapun. Buat grup terlebih dahulu untuk mengundang teman.
                                </Text>
                            )}
                        </ScrollView>

                        <Pressable
                            style={styles.closeModalButton}
                            onPress={() => setIsInviteModalVisible(false)}
                        >
                            <Text style={styles.closeModalText}>Batal</Text>
                        </Pressable>
                    </GlassCard>
                </Pressable>
            </Modal>

            {/* Custom Alert Modal */}
            <CustomAlertModal
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                confirmText="OK"
                onConfirm={hideSocialAlert}
                onCancel={hideSocialAlert}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    searchContainer: {
        flexDirection: 'row',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        gap: spacing.sm,
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
        overflow: 'hidden',
    },
    searchInputWrapper: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.neutral.gray100,
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        gap: spacing.sm,
    },
    searchInput: {
        flex: 1,
        paddingVertical: spacing.sm,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
    },
    scanButton: {
        width: 44,
        height: 44,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabsContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.sm,
        gap: spacing.sm,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
        overflow: 'hidden',
    },
    mainTabsRow: {
        position: 'relative',
        flexDirection: 'row',
        // backgroundColor removed, handled by LinearGradient
        borderRadius: 100, // Pill shape
        padding: spacing.xs,
        // Removed border bottom as it is now a pill container
    },
    mainSlidingPill: {
        // No override needed
    },
    badgeSmall: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.error,
        marginLeft: 6,
    },
    badgeContainer: {
        backgroundColor: colors.error,
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginLeft: 8,
        minWidth: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: {
        color: 'white',
        fontSize: 10,
        fontWeight: 'bold',
    },
    mainTab: {
        flex: 1,
        paddingVertical: spacing.sm + 2,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1,
        borderRadius: 100,
    },
    mainTabActive: {
        // Removed
    },
    mainTabText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.gray600,
    },
    mainTabTextActive: {
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.bold as any,
    },
    subTabsRow: {
        position: 'relative',
        flexDirection: 'row',
        // backgroundColor removed, handled by LinearGradient
        borderRadius: 100, // Pill shape
        padding: spacing.xs,
        marginTop: spacing.xs,
    },
    slidingPill: {
        position: 'absolute',
        backgroundColor: colors.neutral.white, // White pill on gray background
        height: '100%',
        borderRadius: 100,
        margin: spacing.xs, // Match padding
        zIndex: 0,
        ...shadows.sm, // Add subtle shadow for lift
    },
    subTab: {
        flex: 1,
        paddingVertical: spacing.sm, // Slightly smaller vertical padding
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1,
        borderRadius: 100,
    },
    subTabActive: {
        // Removed
    },
    subTabText: {
        fontSize: typography.fontSizes.sm, // Slightly smaller text for subtabs
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.gray600,
    },
    subTabTextActive: {
        color: colors.primary.purple,
        fontWeight: typography.fontWeights.bold as any,
    },
    content: {
        flex: 1,
        padding: spacing.md,
    },
    card: {
        padding: spacing.md,
        marginBottom: spacing.sm,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cardInfo: {
        flex: 1,
    },
    cardTitle: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        marginBottom: 2,
    },
    cardSubtitle: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.xl * 2,
    },
    emptyTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray700,
        marginTop: spacing.md,
        textAlign: 'center',
    },
    emptyMessage: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray500,
        marginTop: spacing.xs,
        textAlign: 'center',
        paddingHorizontal: spacing.lg,
    },
    emptyActions: {
        marginTop: spacing.xl,
        width: '100%',
        paddingHorizontal: spacing.lg,
    },
    primaryButton: {
        backgroundColor: colors.primary.purple,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        ...shadows.md,
    },
    primaryButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    // Friend Search Styles
    sectionTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.md,
    },
    friendCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
        justifyContent: 'space-between',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        ...shadows.sm,
        overflow: 'hidden',
    },
    friendInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    avatarPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        color: colors.primary.purple,
        fontWeight: 'bold',
        fontSize: 16,
    },
    friendName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
    },
    friendStatus: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
    },
    addButton: {
        backgroundColor: colors.primary.purple,
        paddingHorizontal: spacing.sm,
        paddingVertical: 6,
        borderRadius: borderRadius.full,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    addButtonText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    statusBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.full,
    },
    statusAccepted: {
        backgroundColor: colors.success + '20', // 20% opacity
    },
    statusPending: {
        backgroundColor: colors.warning + '20',
    },
    statusBadgeText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: colors.neutral.gray700,
    },
    noResultText: {
        textAlign: 'center',
        color: colors.neutral.gray500,
        marginTop: spacing.xl,
    },
    friendHandle: {
        fontSize: typography.fontSizes.xs,
        color: colors.primary.purple,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    smallButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: borderRadius.md,
        gap: 4,
    },
    smallButtonText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    inviteModal: {
        width: '100%',
        maxHeight: '70%',
        padding: spacing.lg,
        backgroundColor: colors.neutral.white,
    },
    modalTitle: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.xs,
    },
    modalSubtitle: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        marginBottom: spacing.md,
    },
    groupInviteList: {
        marginBottom: spacing.md,
    },
    groupInviteItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.gray100,
    },
    groupInviteTitle: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray800,
    },
    groupInviteInfo: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
    },
    noAdminGroupsText: {
        textAlign: 'center',
        color: colors.neutral.gray500,
        paddingVertical: spacing.xl,
    },
    closeModalButton: {
        alignItems: 'center',
        paddingVertical: spacing.sm,
    },
    closeModalText: {
        color: colors.neutral.gray600,
        fontWeight: 'bold',
    },
    iconButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.primary.purple,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.sm,
    },
    statusIconBadge: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 200,
    },
});
