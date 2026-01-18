import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, FlatList, Image } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { formatCurrency } from '../utils/currency';
import { LinearGradient } from 'expo-linear-gradient';
import { GroupCard } from './GroupCard';

interface GroupSelectionModalProps {
    visible: boolean;
    onClose: () => void;
    onSelectGroup: (group: any) => void;
    action: 'contribute' | 'withdraw';
    groups: any[];
}

export const GroupSelectionModal = ({
    visible,
    onClose,
    onSelectGroup,
    action,
    groups = []
}: GroupSelectionModalProps) => {
    const router = useRouter();
    // Filter and sort groups based on action type
    const filteredGroups = (groups || []).filter(g => {
        // Only show active groups
        if (g.status !== 'active') return false;

        if (action === 'withdraw') {
            // For withdraw: MUST be admin AND target reached
            return g.isAdmin && Number(g.current_amount) >= Number(g.target_amount);
        }
        // For contribute: show all active groups
        return true;
    });

    const renderItem = ({ item }: { item: any }) => {
        const isTargetReached = Number(item.current_amount) >= Number(item.target_amount);
        const isDisabled = action === 'contribute' && item.status === 'completed';

        return (
            <GroupCard
                group={item}
                onPress={() => !isDisabled && onSelectGroup(item)}
            />
        );
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <LinearGradient
                    colors={['rgba(255, 182, 217, 0.98)', 'rgba(192, 132, 252, 0.95)', 'rgba(255, 182, 217, 0.98)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.content}
                >
                    <Pressable onPress={(e) => e.stopPropagation()} style={{ flex: 1 }}>
                        <View style={styles.header}>
                            <Text style={[styles.title, { color: colors.neutral.white }]}>{action === 'contribute' ? 'Pilih Grup untuk Nabung' : 'Pilih Grup untuk Cairkan'}</Text>
                            <Pressable onPress={onClose} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color={colors.neutral.white} />
                            </Pressable>
                        </View>

                        <Text style={[styles.subtitle, { color: 'rgba(255, 255, 255, 0.7)' }]}>
                            {action === 'contribute'
                                ? 'Pilih grup untuk mulai menabung'
                                : 'Pilih grup yang targetnya sudah tercapai'}
                        </Text>

                        {filteredGroups.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="people-outline" size={64} color="rgba(255, 255, 255, 0.4)" />
                                <Text style={[styles.emptyTitle, { color: colors.neutral.white }]}>Anda belum masuk ke group manapun</Text>
                                <Text style={[styles.emptyMessage, { color: 'rgba(255, 255, 255, 0.7)' }]}>
                                    Ayo buat grup dan mulai menabung bersama!
                                </Text>
                                <View style={styles.emptyActions}>
                                    <Pressable
                                        style={[styles.primaryButton, { backgroundColor: colors.neutral.white }]}
                                        onPress={() => {
                                            onClose();
                                            setTimeout(() => router.push('/create-group'), 300);
                                        }}
                                    >
                                        <Text style={[styles.primaryButtonText, { color: colors.primary.purple }]}>Buat Grup</Text>
                                    </Pressable>
                                    <Pressable
                                        style={[styles.secondaryButton, { borderColor: colors.neutral.white, backgroundColor: 'transparent' }]}
                                        onPress={() => {
                                            onClose();
                                            setTimeout(() => router.push('/scan-qr'), 300);
                                        }}
                                    >
                                        <Ionicons name="qr-code-outline" size={20} color={colors.neutral.white} style={{ marginRight: 8 }} />
                                        <Text style={[styles.secondaryButtonText, { color: colors.neutral.white }]}>Scan QR untuk Gabung</Text>
                                    </Pressable>
                                </View>
                            </View>
                        ) : (
                            <FlatList
                                data={filteredGroups}
                                keyExtractor={item => item.id}
                                renderItem={renderItem}
                                contentContainerStyle={styles.list}
                                showsVerticalScrollIndicator={false}
                            />
                        )}
                    </Pressable>
                </LinearGradient>
            </Pressable>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    content: {
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        padding: spacing.lg,
        height: '60%',
        ...shadows.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    subtitle: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
        marginBottom: spacing.md,
    },
    closeButton: {
        padding: spacing.xs,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: borderRadius.full,
    },
    list: {
        paddingTop: spacing.sm,
        paddingBottom: spacing.xl,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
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
        width: '100%',
        paddingHorizontal: spacing.lg,
        marginTop: spacing.xl,
        gap: spacing.sm,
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
    secondaryButton: {
        backgroundColor: colors.neutral.white,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.lg,
        borderWidth: 2,
        borderColor: colors.primary.purple,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.primary.purple,
    },
});
