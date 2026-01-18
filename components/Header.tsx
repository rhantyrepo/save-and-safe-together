import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useApp } from '../context/AppContext';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';

interface HeaderProps {
    title: string;
    showBack?: boolean;
    rightIcon?: any;
    onRightPress?: () => void;
    rightComponent?: React.ReactNode;
    rightActions?: Array<{ icon: any, onPress: () => void, showBadge?: boolean }>;
    onNotificationPress?: () => void;
    backgroundColor?: readonly [string, string, ...string[]];
}

export const Header = ({
    title,
    showBack = false,
    rightIcon,
    onRightPress,
    rightComponent,
    rightActions,
    onNotificationPress,
    backgroundColor = ['#E9D5FF', '#FBCFE8'], // Global Vibrant Gradient
    outerContainerStyle
}: HeaderProps & { outerContainerStyle?: any }) => {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const { getAdminPendingTransactions } = useApp();
    const pendingTrans = getAdminPendingTransactions();
    const hasNotifications = pendingTrans.length > 0;

    return (
        <View style={[styles.container, outerContainerStyle]}>
            <LinearGradient
                colors={backgroundColor}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                    styles.gradient,
                    { paddingTop: insets.top }
                ]}
            >
                <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
                <View style={styles.content}>
                    {/* Left: Back Icon or Spacer */}
                    <View style={styles.sideContainer}>
                        {showBack ? (
                            <Pressable
                                style={styles.iconButton}
                                onPress={() => router.back()}
                            >
                                <Ionicons name="arrow-back" size={24} color={colors.neutral.white} />
                            </Pressable>
                        ) : (
                            <View style={{ width: 44 }} />
                        )}
                    </View>

                    {/* Center: Title */}
                    <View style={styles.centerContainer}>
                        <Text style={styles.title} numberOfLines={1}>{title}</Text>
                    </View>

                    {/* Right: Custom Component or Actions */}
                    <View style={[styles.sideContainer, { alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'flex-end', gap: 4 }]}>
                        {rightIcon ? (
                            <Pressable style={styles.iconButton} onPress={onRightPress || (() => { })}>
                                <Ionicons name={rightIcon} size={24} color={colors.neutral.white} />
                            </Pressable>
                        ) : rightComponent ? (
                            rightComponent
                        ) : rightActions ? (
                            rightActions.map((action, idx) => (
                                <Pressable key={idx} style={styles.iconButton} onPress={action.onPress}>
                                    <Ionicons name={action.icon} size={24} color={colors.neutral.white} />
                                    {action.showBadge && <View style={styles.badge} />}
                                </Pressable>
                            ))
                        ) : (
                            <Pressable style={styles.iconButton} onPress={onNotificationPress || (() => { })}>
                                <Ionicons name="notifications-outline" size={24} color={colors.neutral.white} />
                                {hasNotifications && <View style={styles.badge} />}
                            </Pressable>
                        )}
                    </View>
                </View>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        zIndex: 10,
        ...shadows.md,
    },
    gradient: {
        borderBottomLeftRadius: borderRadius.xl,
        borderBottomRightRadius: borderRadius.xl,
        paddingBottom: spacing.md,
        paddingHorizontal: spacing.md,
    },
    content: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        height: 60,
    },
    sideContainer: {
        minWidth: 60,
        justifyContent: 'center',
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: typography.fontSizes.xl, // Slightly smaller to fit center
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
        textAlign: 'center',
    },
    iconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    badge: {
        position: 'absolute',
        top: 10,
        right: 12,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: colors.primary.gold,
        borderWidth: 2,
        borderColor: 'transparent',
    }
});
