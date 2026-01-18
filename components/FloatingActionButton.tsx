import React, { memo, useState } from 'react';
import { useApp } from '../context/AppContext';

import { View, Text, StyleSheet, Pressable, Share } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withDelay,
    interpolate,
    Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, typography, borderRadius, gradients, animations, shadows } from '../constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedIcon = Animated.createAnimatedComponent(Ionicons);

export const FloatingActionButton = memo(() => {
    const pathname = usePathname();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [speedDialOpen, setSpeedDialOpen] = useState(false);

    // Rotation animation
    const rotation = useSharedValue(0);
    // Scale animation (Shrink & Pop)
    const scale = useSharedValue(1);

    React.useEffect(() => {
        // Rotate 45 degrees when open (forming an X if the icon is '+')
        rotation.value = withTiming(speedDialOpen ? 45 : 0, {
            duration: 300,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1)
        });
    }, [speedDialOpen]);

    // SHRINK & POP when path changes
    React.useEffect(() => {
        // 1. Shrink phase (synchronized with bottom nav shrink)
        scale.value = withTiming(0, {
            duration: 200,
            easing: Easing.in(Easing.quad)
        });

        // 2. Pop phase (after navigation move/delay)
        // Wait for 200 (shrink) + 380 (move) - say 500ms
        scale.value = withDelay(500, withTiming(1, {
            duration: 300,
            easing: Easing.out(Easing.back(1.5))
        }));
    }, [pathname]);

    const animatedIconStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotation.value}deg` }]
    }));

    const animatedFabStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: interpolate(scale.value, [0, 0.5], [0, 1])
    }));

    const getIconName = (): 'wallet-outline' | 'add' | 'share-social' => {
        if (pathname.includes('dashboard')) return 'wallet-outline';
        if (pathname.includes('social')) return 'add';
        if (pathname.includes('profile')) return 'share-social';
        return 'add';
    };

    const { isModalActive, groups } = useApp();

    const handlePress = () => {
        if (pathname.includes('dashboard')) {
            // Open the contribute modal via route params (like Nabung button)
            router.setParams({ action: 'contribute' });
        } else if (pathname.includes('social')) {
            setSpeedDialOpen(!speedDialOpen);
        } else if (pathname.includes('profile')) {
            // Trigger share modal via route param on profile page
            router.setParams({ action: 'share' });
        }
    };

    const iconName = getIconName();

    // FAB should hide if ANY modal is open
    const shouldHide = isModalActive;

    return (
        <>
            <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
                {/* Speed dial */}
                {/* Speed dial */}
                {pathname.includes('social') && (
                    <View
                        style={styles.speedDialContainer}
                        pointerEvents={speedDialOpen ? 'box-none' : 'none'}
                    >
                        <SpeedDialButton
                            iconName="person-add"
                            label="Tambah Teman"
                            visible={speedDialOpen}
                            enterDelay={100} // Top enters SECOND
                            exitDelay={0}    // Top exits FIRST
                            onPress={() => {
                                setSpeedDialOpen(false);
                                router.push('/scan-qr');
                            }}
                        />
                        <SpeedDialButton
                            iconName="people"
                            label="Buat Grup"
                            visible={speedDialOpen}
                            enterDelay={0}   // Bottom enters FIRST
                            exitDelay={100}  // Bottom exits SECOND
                            onPress={() => {
                                setSpeedDialOpen(false);
                                router.push('/create-group');
                            }}
                        />
                    </View>
                )}

                {/* Circular FAB */}
                {!shouldHide && (
                    <AnimatedPressable onPress={handlePress} style={animatedFabStyle}>
                        <LinearGradient
                            colors={gradients.holographic}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.fab}
                        >
                            {/* Only animate rotation if it's the 'add' icon in social tab */}
                            {pathname.includes('social') ? (
                                <AnimatedIcon
                                    name={iconName}
                                    size={28}
                                    color="#FFFFFF"
                                    style={animatedIconStyle}
                                />
                            ) : (
                                <Ionicons name={iconName} size={28} color="#FFFFFF" />
                            )}
                        </LinearGradient>
                    </AnimatedPressable>
                )}
            </View>
        </>
    );
});

interface SpeedDialButtonProps {
    iconName: 'person-add' | 'people';
    label: string;
    visible: boolean;
    onPress: () => void;
    enterDelay?: number;
    exitDelay?: number;
}

const SpeedDialButton = memo<SpeedDialButtonProps>(({ iconName, label, visible, onPress, enterDelay = 0, exitDelay = 0 }) => {
    // Increased translation distance to pop "from" the button below
    const translateY = useSharedValue(60);
    const opacity = useSharedValue(0); // Button opacity

    // Label specific animations
    const labelTranslateX = useSharedValue(20); // Start slightly to the right (hidden)
    const labelOpacity = useSharedValue(0);

    React.useEffect(() => {
        if (visible) {
            // ENTER SEQUENCE
            // 1. Button moves up + fades in
            translateY.value = withDelay(enterDelay, withTiming(0, {
                duration: 300,
                easing: Easing.out(Easing.back(1.5)),
            }));
            opacity.value = withDelay(enterDelay, withTiming(1, {
                duration: 200,
            }));

            // 2. Wait until button is almost there (e.g., 200ms), then swipe label LEFT + fade in
            // "Stack until button reach its place first"
            const labelDelay = enterDelay + 250;
            labelTranslateX.value = withDelay(labelDelay, withTiming(0, { // Swipe to 0 (Left)
                duration: 300,
                easing: Easing.out(Easing.cubic),
            }));
            labelOpacity.value = withDelay(labelDelay, withTiming(1, {
                duration: 200,
            }));

        } else {
            // EXIT SEQUENCE
            // 1. Label swipes RIGHT + fades out FIRST
            labelTranslateX.value = withDelay(exitDelay, withTiming(20, { // Swipe to Right
                duration: 200,
                easing: Easing.in(Easing.quad),
            }));
            labelOpacity.value = withDelay(exitDelay, withTiming(0, {
                duration: 150,
            }));

            // 2. Wait for label to disappear (e.g., 150ms), then button moves down + fades out
            const buttonExitDelay = exitDelay + 150;
            translateY.value = withDelay(buttonExitDelay, withTiming(60, {
                duration: 250, // Slightly slower exit for effect
                easing: Easing.in(Easing.back(1.2)), // "Unstack" or drop effect
            }));
            opacity.value = withDelay(buttonExitDelay, withTiming(0, {
                duration: 200,
            }));
        }
    }, [visible, enterDelay, exitDelay]);

    const animatedButtonStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value }],
        opacity: opacity.value,
    }));

    const animatedLabelStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: labelTranslateX.value }],
        opacity: labelOpacity.value,
    }));

    return (
        <Animated.View style={[styles.speedDialButton, animatedButtonStyle]}>
            <Pressable onPress={onPress} style={styles.speedDialPressable}>
                {/* Apply separate animated style to the label container */}
                <Animated.View style={animatedLabelStyle}>
                    <Text style={styles.speedDialLabel}>{label}</Text>
                </Animated.View>

                <LinearGradient
                    colors={['rgba(255, 182, 217, 0.95)', 'rgba(192, 132, 252, 0.85)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.miniFab}
                >
                    <Ionicons name={iconName} size={24} color="#FFFFFF" />
                </LinearGradient>
            </Pressable>
        </Animated.View>
    );
});

const FAB_SIZE = 60;

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        bottom: 0,
        right: spacing.md,
        alignItems: 'flex-end', // Ensure right alignment
        width: 'auto', // Allow it to size based on content but stay right aligned
    },
    fab: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: FAB_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.primary.purple,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.6,
        shadowRadius: 16,
        elevation: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    speedDialContainer: {
        marginBottom: spacing.md,
        gap: spacing.sm,
        alignItems: 'flex-end', // Align items to the right
        width: 250, // Increased width to accommodate larger buttons and labels
    },
    speedDialButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end', // Push content to right
        width: '100%',
    },
    speedDialPressable: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    miniFab: {
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: FAB_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 6,
        marginLeft: spacing.sm, // Margin left since it's now on the right of text
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    speedDialLabel: {
        marginRight: 0, // Reset default
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.lg,
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.medium as any,
        color: colors.neutral.gray800,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
    },
    // ... modal styles unchanged
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: '85%',
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.xl,
        padding: spacing.xl,
        alignItems: 'center',
        ...shadows.lg,
    },
    modalIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.primary.pinkLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.md,
    },
    modalTitle: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.md,
        textAlign: 'center',
    },
    modalButton: {
        backgroundColor: colors.primary.purple,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderRadius: borderRadius.lg,
        minWidth: 200,
        alignItems: 'center',
    },
    modalButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    groupPicker: {
        width: '100%',
        marginTop: spacing.md,
    },
    groupOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.md,
        backgroundColor: colors.neutral.gray50,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
    },
    groupOptionText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
        fontWeight: typography.fontWeights.medium as any,
    },
    qrContainer: {
        alignItems: 'center',
        width: '100%',
    },
    qrMockup: {
        padding: spacing.lg,
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
        marginBottom: spacing.md,
        ...shadows.sm,
    },
    qrText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        textAlign: 'center',
        marginBottom: spacing.lg,
    },
});

FloatingActionButton.displayName = 'FloatingActionButton';
SpeedDialButton.displayName = 'SpeedDialButton';
