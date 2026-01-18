import { View, Text, StyleSheet, Modal, Pressable, Share } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import QRCode from 'react-native-qrcode-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';

interface ShareProfileModalProps {
    visible: boolean;
    onClose: () => void;
    user: {
        name: string;
        username?: string;
    };
}

export const ShareProfileModal: React.FC<ShareProfileModalProps> = ({ visible, onClose, user }) => {
    // Construct share URL - fallback to dummy if no username
    const username = user.username || 'user';
    const shareUrl = `https://safelyfinance.app/user/@${username}`;

    const handleCopyLink = async () => {
        try {
            await Share.share({
                message: shareUrl,
                title: 'Link Profil',
            });
        } catch (error) {
            console.error('Share error:', error);
        }
    };

    const handleNativeShare = async () => {
        try {
            await Share.share({
                message: `Halo! Ayo berteman di Save & Safe Together. Cek profil aku di sini: ${shareUrl}`,
                title: `Profil ${user.name}`,
            });
        } catch (error) {
            console.error('Share error:', error);
        }
    };

    // All social share handlers now just use native share directly
    const handleShareWhatsApp = () => handleNativeShare();
    const handleShareInstagram = () => handleNativeShare();
    const handleShareFacebook = () => handleNativeShare();
    const handleShareX = () => handleNativeShare();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable
                    style={styles.modalContentWrapper}
                    onPress={(e) => e.stopPropagation()}
                >
                    <LinearGradient
                        colors={['rgba(255, 182, 217, 0.9)', 'rgba(192, 132, 252, 0.85)', 'rgba(255, 182, 217, 0.9)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.modalContent}
                    >
                        {/* Header */}
                        <View style={styles.header}>
                            <Text style={[styles.title, { color: colors.neutral.white }]}>Bagikan Profil</Text>
                            <Pressable onPress={onClose} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color={colors.neutral.white} />
                            </Pressable>
                        </View>

                        {/* QR Code */}
                        <View style={styles.qrContainer}>
                            <View style={styles.qrWrapper}>
                                <QRCode
                                    value={shareUrl}
                                    size={180}
                                    backgroundColor={colors.neutral.white}
                                />
                            </View>
                            <Text style={[styles.qrLabel, { color: 'rgba(255, 255, 255, 0.8)' }]}>Scan QR untuk berteman</Text>
                            <Text style={[styles.userName, { color: colors.neutral.white }]}>@{username}</Text>
                        </View>

                        {/* Copy Link */}
                        <Pressable style={styles.option} onPress={handleCopyLink}>
                            <View style={styles.optionIcon}>
                                <Ionicons name="link" size={24} color={colors.primary.purple} />
                            </View>
                            <View style={styles.optionContent}>
                                <Text style={[styles.optionTitle, { color: colors.neutral.white }]}>Salin Link Profil</Text>
                                <Text style={[styles.optionSubtitle, { color: 'rgba(255, 255, 255, 0.6)' }]} numberOfLines={1}>{shareUrl}</Text>
                            </View>
                            <Ionicons name="copy-outline" size={20} color="rgba(255, 255, 255, 0.4)" />
                        </Pressable>

                        {/* Social Share Options */}
                        <Text style={[styles.sectionTitle, { color: 'rgba(255, 255, 255, 0.8)' }]}>Bagikan ke</Text>

                        <View style={styles.socialGrid}>
                            <Pressable style={styles.socialButton} onPress={handleShareWhatsApp}>
                                <View style={[styles.socialIconContainer, { backgroundColor: '#25D366' }]}>
                                    <Ionicons name="logo-whatsapp" size={28} color={colors.neutral.white} />
                                </View>
                                <Text style={[styles.socialLabel, { color: colors.neutral.white }]}>WhatsApp</Text>
                            </Pressable>

                            <Pressable style={styles.socialButton} onPress={handleShareInstagram}>
                                <View style={[styles.socialIconContainer, { backgroundColor: '#E4405F' }]}>
                                    <Ionicons name="logo-instagram" size={28} color={colors.neutral.white} />
                                </View>
                                <Text style={[styles.socialLabel, { color: colors.neutral.white }]}>Instagram</Text>
                            </Pressable>

                            <Pressable style={styles.socialButton} onPress={handleShareFacebook}>
                                <View style={[styles.socialIconContainer, { backgroundColor: '#1877F2' }]}>
                                    <Ionicons name="logo-facebook" size={28} color={colors.neutral.white} />
                                </View>
                                <Text style={[styles.socialLabel, { color: colors.neutral.white }]}>Facebook</Text>
                            </Pressable>

                            <Pressable style={styles.socialButton} onPress={handleShareX}>
                                <View style={[styles.socialIconContainer, { backgroundColor: '#000000' }]}>
                                    <Ionicons name="logo-twitter" size={28} color={colors.neutral.white} />
                                </View>
                                <Text style={[styles.socialLabel, { color: colors.neutral.white }]}>X</Text>
                            </Pressable>

                            <Pressable style={styles.socialButton} onPress={handleNativeShare}>
                                <View style={[styles.socialIconContainer, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]}>
                                    <Ionicons name="share-social" size={28} color={colors.neutral.white} />
                                </View>
                                <Text style={[styles.socialLabel, { color: colors.neutral.white }]}>Lainnya</Text>
                            </Pressable>
                        </View>
                    </LinearGradient>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    modalContentWrapper: {
        width: '100%',
        maxWidth: 400,
        borderRadius: borderRadius.xl,
        ...shadows.lg,
        overflow: 'hidden',
    },
    modalContent: {
        width: '100%',
        padding: spacing.xl,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    closeButton: {
        padding: spacing.xs,
    },
    qrContainer: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    qrWrapper: {
        padding: spacing.md,
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
        marginBottom: spacing.sm,
        ...shadows.sm,
    },
    qrLabel: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        marginTop: spacing.xs,
    },
    userName: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purple,
        marginTop: spacing.xs,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: borderRadius.lg,
        marginBottom: spacing.lg,
    },
    optionIcon: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    optionContent: {
        flex: 1,
        marginRight: spacing.sm,
    },
    optionTitle: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray900,
        marginBottom: 2,
    },
    optionSubtitle: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
    },
    sectionTitle: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginBottom: spacing.md,
    },
    socialGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.md,
        justifyContent: 'space-between',
    },
    socialButton: {
        alignItems: 'center',
        width: '18%',
        minWidth: 60,
    },
    socialIconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.xs,
        ...shadows.sm,
    },
    socialLabel: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray700,
        textAlign: 'center',
    },
});
