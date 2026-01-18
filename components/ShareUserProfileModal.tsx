import React from 'react';
import { View, Text, StyleSheet, Pressable, Share } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import QRCode from 'react-native-qrcode-svg';

import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { CustomModal } from './CustomModal';

interface ShareUserProfileModalProps {
    visible: boolean;
    onClose: () => void;
    userId: string;
    userName: string;
}

export const ShareUserProfileModal = ({ visible, onClose, userId, userName }: ShareUserProfileModalProps) => {
    const deepLink = `savesafe://user/${userId}`;

    const handleShareLink = async () => {
        try {
            await Share.share({
                message: deepLink,
                title: 'Link Profil',
            });
        } catch (error) {
            console.error('Error sharing link:', error);
        }
    };

    const handleShareWithMessage = async () => {
        try {
            await Share.share({
                message: `Lihat profil ${userName} di Save & Safe Together!\n${deepLink}`,
                title: `Profil ${userName}`,
            });
        } catch (error) {
            console.error('Error sharing:', error);
        }
    };

    return (
        <CustomModal visible={visible} onClose={onClose} title="Bagikan Profil">
            <View style={styles.content}>
                {/* QR Code */}
                <View style={styles.qrContainer}>
                    <QRCode
                        value={deepLink}
                        size={180}
                        color={colors.primary.purpleDark}
                        backgroundColor="white"
                    />
                </View>
                <Text style={styles.qrLabel}>Scan untuk melihat profil</Text>

                {/* Deep Link */}
                <View style={styles.linkContainer}>
                    <Text style={styles.linkText} numberOfLines={1}>{deepLink}</Text>
                </View>

                {/* Actions */}
                <View style={styles.actionsRow}>
                    <Pressable style={styles.actionButton} onPress={handleShareLink}>
                        <View style={styles.actionIcon}>
                            <Ionicons name="link-outline" size={22} color={colors.primary.purple} />
                        </View>
                        <Text style={styles.actionLabel}>Salin Link</Text>
                    </Pressable>

                    <Pressable style={styles.actionButton} onPress={handleShareWithMessage}>
                        <View style={styles.actionIcon}>
                            <Ionicons name="share-social-outline" size={22} color={colors.primary.purple} />
                        </View>
                        <Text style={styles.actionLabel}>Bagikan</Text>
                    </Pressable>
                </View>
            </View>
        </CustomModal>
    );
};

const styles = StyleSheet.create({
    content: {
        alignItems: 'center',
        paddingVertical: spacing.md,
    },
    qrContainer: {
        padding: spacing.lg,
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.xl,
        ...shadows.md,
    },
    qrLabel: {
        marginTop: spacing.md,
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray500,
    },
    linkContainer: {
        marginTop: spacing.lg,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        backgroundColor: colors.neutral.gray100,
        borderRadius: borderRadius.md,
        maxWidth: '100%',
    },
    linkText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        fontFamily: 'monospace',
    },
    actionsRow: {
        flexDirection: 'row',
        marginTop: spacing.xl,
        gap: spacing.xl,
    },
    actionButton: {
        alignItems: 'center',
        gap: spacing.xs,
    },
    actionIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionLabel: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray700,
        fontWeight: typography.fontWeights.medium as any,
    },
});
