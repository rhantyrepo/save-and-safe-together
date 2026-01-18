import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, FlatList, TextInput, ActivityIndicator } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../context/AppContext';
import { profileService } from '../services/profileService';

interface Friend {
    id: string;
    full_name: string;
    email: string;
}

interface FriendSelectionModalProps {
    visible: boolean;
    onClose: () => void;
    onInvite: (friendIds: string[]) => void | Promise<void>;
}

export const FriendSelectionModal: React.FC<FriendSelectionModalProps> = ({
    visible,
    onClose,
    onInvite
}) => {
    const [friends, setFriends] = useState<Friend[]>([]);
    const [filteredFriends, setFilteredFriends] = useState<Friend[]>([]);
    const [selectedFriends, setSelectedFriends] = useState<Set<string>>(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (visible) {
            loadFriends();
        } else {
            // Reset on close
            setSearchQuery('');
            setSelectedFriends(new Set());
        }
    }, [visible]);

    useEffect(() => {
        // Filter friends based on search query
        if (searchQuery.trim() === '') {
            setFilteredFriends(friends);
        } else {
            const query = searchQuery.toLowerCase();
            setFilteredFriends(
                friends.filter(friend =>
                    friend.full_name.toLowerCase().includes(query) ||
                    friend.email.toLowerCase().includes(query)
                )
            );
        }
    }, [searchQuery, friends]);

    const { user } = useApp();

    const loadFriends = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const friendsData = await profileService.getFriends(user.id);
            // Map to local Friend interface
            const formattedFriends = friendsData.map((f: any) => ({
                id: f.id,
                full_name: f.full_name || 'Teman',
                email: f.email || '',
                // Add avatar if needed by UI later
            }));
            setFriends(formattedFriends);
        } catch (error) {
            console.error('Error loading friends:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleFriendSelection = (friendId: string) => {
        const newSelection = new Set(selectedFriends);
        if (newSelection.has(friendId)) {
            newSelection.delete(friendId);
        } else {
            newSelection.add(friendId);
        }
        setSelectedFriends(newSelection);
    };

    const handleInvite = async () => {
        if (selectedFriends.size === 0) return;

        setSubmitting(true);
        try {
            await onInvite(Array.from(selectedFriends));
            onClose();
        } catch (error) {
            console.error('Error inviting friends:', error);
        } finally {
            setSubmitting(false);
        }
    };

    const renderFriend = ({ item }: { item: Friend }) => {
        const isSelected = selectedFriends.has(item.id);

        return (
            <Pressable
                style={[styles.friendCard, isSelected && styles.friendCardSelected]}
                onPress={() => toggleFriendSelection(item.id)}
            >
                <View style={styles.friendAvatar}>
                    <Ionicons name="person" size={24} color={colors.neutral.white} />
                </View>
                <View style={styles.friendInfo}>
                    <Text style={styles.friendName}>{item.full_name}</Text>
                    <Text style={styles.friendEmail}>{item.email}</Text>
                </View>
                <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                    {isSelected && (
                        <Ionicons name="checkmark" size={18} color={colors.primary.purple} />
                    )}
                </View>
            </Pressable>
        );
    };


    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <LinearGradient
                    colors={['rgba(255, 182, 217, 0.9)', 'rgba(192, 132, 252, 0.85)', 'rgba(255, 182, 217, 0.9)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.modalContent}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.title}>Undang Teman</Text>
                        <Pressable onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.neutral.white} />
                        </Pressable>
                    </View>

                    {/* Search Bar */}
                    <View style={styles.searchContainer}>
                        <Ionicons name="search" size={20} color="rgba(255,255,255,0.6)" />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Cari teman..."
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholderTextColor="rgba(255,255,255,0.4)"
                        />
                        {searchQuery.length > 0 && (
                            <Pressable onPress={() => setSearchQuery('')}>
                                <Ionicons name="close-circle" size={20} color={colors.neutral.white} />
                            </Pressable>
                        )}
                    </View>

                    {/* Friends List */}
                    {loading ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={colors.neutral.white} />
                        </View>
                    ) : filteredFriends.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="people-outline" size={64} color="rgba(255,255,255,0.3)" />
                            <Text style={styles.emptyText}>
                                {searchQuery ? 'Tidak ada teman yang cocok' : 'Belum ada teman'}
                            </Text>
                        </View>
                    ) : (
                        <FlatList
                            data={filteredFriends}
                            renderItem={renderFriend}
                            keyExtractor={(item) => item.id}
                            style={styles.friendsList}
                            contentContainerStyle={styles.friendsListContent}
                        />
                    )}

                    {/* Action Buttons */}
                    <View style={styles.actions}>
                        <Text style={styles.selectionCount}>
                            {selectedFriends.size} teman dipilih
                        </Text>
                        <Pressable
                            style={[
                                styles.inviteButton,
                                (selectedFriends.size === 0 || submitting) && styles.inviteButtonDisabled
                            ]}
                            onPress={handleInvite}
                            disabled={selectedFriends.size === 0 || submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color={colors.primary.purple} />
                            ) : (
                                <>
                                    <Ionicons name="send" size={20} color={colors.primary.purple} />
                                    <Text style={styles.inviteButtonText}>Kirim Undangan</Text>
                                </>
                            )}
                        </Pressable>
                    </View>
                </LinearGradient>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: borderRadius['2xl'],
        borderTopRightRadius: borderRadius['2xl'],
        height: '85%',
        paddingTop: spacing.lg,
        paddingHorizontal: spacing.lg,
        ...shadows.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    closeButton: {
        padding: spacing.xs,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.full,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    searchInput: {
        flex: 1,
        fontSize: typography.fontSizes.base,
        color: colors.neutral.white,
        paddingVertical: spacing.xs,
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
        paddingVertical: spacing.xl * 2,
    },
    emptyText: {
        fontSize: typography.fontSizes.base,
        color: 'rgba(255,255,255,0.6)',
        marginTop: spacing.md,
    },
    friendsList: {
        flex: 1,
    },
    friendsListContent: {
        paddingBottom: spacing.md,
    },
    friendCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    friendCardSelected: {
        borderColor: colors.neutral.white,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    friendAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    friendInfo: {
        flex: 1,
    },
    friendName: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
        marginBottom: 2,
    },
    friendEmail: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.7)',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxSelected: {
        backgroundColor: colors.neutral.white,
        borderColor: colors.neutral.white,
    },
    actions: {
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.2)',
        paddingTop: spacing.md,
        paddingBottom: spacing.lg,
    },
    selectionCount: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    inviteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.neutral.white,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        gap: spacing.sm,
        ...shadows.sm,
    },
    inviteButtonDisabled: {
        backgroundColor: 'rgba(255,255,255,0.5)',
        opacity: 0.5,
    },
    inviteButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.primary.purple,
    },
});
