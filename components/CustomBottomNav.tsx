import React, { memo, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, Keyboard } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withSpring,
    withSequence,
    interpolate,
    Extrapolation,
    SharedValue,
    runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { useApp } from '../context/AppContext';
import { colors, spacing, typography, borderRadius } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
// Reduced width to leave room for FAB on the right (~70px for FAB + margin)
const FAB_SPACE = 80;
const NAV_WIDTH = SCREEN_WIDTH - FAB_SPACE - 32; // 32px total horizontal margin
const CONTAINER_WIDTH = Math.min(NAV_WIDTH, 340);
const MARGIN_LEFT = 16; // Fixed left margin
const NAV_PADDING = 8;

const AVAILABLE_WIDTH = CONTAINER_WIDTH - (NAV_PADDING * 2);
// 3 tabs: Active = 2x Inactive. Total = 4 units.
const INACTIVE_WIDTH = AVAILABLE_WIDTH / 4;
const ACTIVE_WIDTH = INACTIVE_WIDTH * 2;

// Circle size for shrink animation
const CIRCLE_SIZE = 48;

type TabKey = 'dashboard' | 'social' | 'profile';

interface TabConfig {
    key: TabKey;
    path: string;
    iconName: keyof typeof Ionicons.glyphMap;
    iconNameOutline: keyof typeof Ionicons.glyphMap;
    label: string;
}

const tabs: TabConfig[] = [
    { key: 'dashboard', path: '/dashboard', iconName: 'home', iconNameOutline: 'home-outline', label: 'Beranda' },
    { key: 'social', path: '/social', iconName: 'people', iconNameOutline: 'people-outline', label: 'Teman' },
    { key: 'profile', path: '/profile', iconName: 'person', iconNameOutline: 'person-outline', label: 'Profil' },
];

export const CustomBottomNav = memo(() => {
    const router = useRouter();
    const pathname = usePathname();
    const insets = useSafeAreaInsets();
    const { friendRequestCount } = useApp();
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    useEffect(() => {
        const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
        const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
        return () => { showSub.remove(); hideSub.remove(); };
    }, []);

    const currentIndex = useMemo(() => {
        if (pathname.includes('social')) return 1;
        if (pathname.includes('profile')) return 2;
        return 0; // Default dashboard
    }, [pathname]);

    const pillPosition = useSharedValue(currentIndex);
    const pillWidth = useSharedValue(ACTIVE_WIDTH);
    const pillHeight = useSharedValue(48);
    const isDragging = useSharedValue(false);
    const dragX = useSharedValue(0);
    const dragY = useSharedValue(0);

    // Sync pill position on path change
    useEffect(() => {
        pillPosition.value = withSpring(currentIndex, {
            damping: 20,
            stiffness: 150,
            overshootClamping: true, // Smooth, no bounce
        });
    }, [currentIndex]);

    const navigateTo = (path: string) => {
        router.push(path as any);
    };

    const handleTabPress = (index: number, path: string) => {
        // Shrink to circle animation before moving
        pillWidth.value = withSequence(
            withTiming(CIRCLE_SIZE, { duration: 150 }),
            withSpring(ACTIVE_WIDTH, {
                damping: 18,
                stiffness: 180,
                overshootClamping: true, // Smooth, no bounce
            })
        );

        pillPosition.value = withSpring(index, {
            damping: 20,
            stiffness: 150,
            overshootClamping: true, // Smooth, no bounce
        });

        navigateTo(path);
    };

    // Long press + Pan gesture for hold-and-drag
    const longPressGesture = Gesture.LongPress()
        .minDuration(300)
        .onStart(() => {
            isDragging.value = true;
            // Shrink to circle
            pillWidth.value = withTiming(CIRCLE_SIZE, { duration: 150 });
            pillHeight.value = withTiming(CIRCLE_SIZE, { duration: 150 });
        });

    const panGesture = Gesture.Pan()
        .manualActivation(true)
        .onTouchesMove((e, state) => {
            if (isDragging.value) {
                state.activate();
            }
        })
        .onUpdate((e) => {
            if (isDragging.value) {
                dragX.value = e.translationX;
                dragY.value = e.translationY;
            }
        })
        .onEnd((e) => {
            if (isDragging.value) {
                // Calculate which tab the pill was dropped on
                const currentX = pillPosition.value * INACTIVE_WIDTH + dragX.value;
                let targetIndex = Math.round(currentX / INACTIVE_WIDTH);
                targetIndex = Math.max(0, Math.min(2, targetIndex));

                // Navigate to target tab
                const targetPath = tabs[targetIndex].path;
                runOnJS(navigateTo)(targetPath);

                // Reset drag and expand back
                dragX.value = withSpring(0, { damping: 20, stiffness: 180, overshootClamping: true });
                dragY.value = withSpring(0, { damping: 20, stiffness: 180, overshootClamping: true });
                pillWidth.value = withSpring(ACTIVE_WIDTH, {
                    damping: 18,
                    stiffness: 180,
                    overshootClamping: true,
                });
                pillHeight.value = withSpring(48, { damping: 18, stiffness: 180, overshootClamping: true });
                isDragging.value = false;
            }
        });

    const composedGesture = Gesture.Simultaneous(longPressGesture, panGesture);

    const pillAnimatedStyle = useAnimatedStyle(() => {
        const baseTranslateX = pillPosition.value * INACTIVE_WIDTH;
        return {
            transform: [
                { translateX: baseTranslateX + dragX.value },
                { translateY: dragY.value },
            ],
            width: pillWidth.value,
            height: pillHeight.value,
            borderRadius: interpolate(
                pillWidth.value,
                [CIRCLE_SIZE, ACTIVE_WIDTH],
                [CIRCLE_SIZE / 2, 24],
                Extrapolation.CLAMP
            ),
        };
    });

    if (keyboardVisible) return null;

    return (
        <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <GestureDetector gesture={composedGesture}>
                <View style={styles.container}>
                    <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                    <LinearGradient
                        colors={['rgba(255, 255, 255, 0.8)', 'rgba(240, 230, 255, 0.5)']}
                        style={StyleSheet.absoluteFill}
                    />

                    <View style={styles.tabsContainer}>
                        {/* Sliding Pill Background */}
                        <Animated.View style={[styles.slidingPill, pillAnimatedStyle]}>
                            <LinearGradient
                                colors={['rgba(255, 182, 217, 0.4)', 'rgba(192, 132, 252, 0.3)']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={StyleSheet.absoluteFill}
                            />
                        </Animated.View>

                        {tabs.map((tab, index) => (
                            <FluidTab
                                key={tab.key}
                                tab={tab}
                                isActive={currentIndex === index}
                                onPress={() => handleTabPress(index, tab.path)}
                                badgeCount={tab.key === 'social' ? friendRequestCount : 0}
                            />
                        ))}
                    </View>
                </View>
            </GestureDetector>
        </View>
    );
});

interface FluidTabProps {
    tab: TabConfig;
    isActive: boolean;
    onPress: () => void;
    badgeCount?: number;
}

const FluidTab = memo<FluidTabProps>(({ tab, isActive, onPress, badgeCount = 0 }) => {
    const tabStyle = useAnimatedStyle(() => {
        return {
            width: withTiming(isActive ? ACTIVE_WIDTH : INACTIVE_WIDTH, { duration: 300 }),
        };
    });

    const iconStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateX: withTiming(isActive ? -10 : 0, { duration: 300 }) }],
        };
    });

    const textStyle = useAnimatedStyle(() => {
        return {
            opacity: withTiming(isActive ? 1 : 0, { duration: 300 }),
            transform: [{ translateX: withTiming(isActive ? 4 : 20, { duration: 300 }) }],
        };
    });

    return (
        <Pressable
            onPress={onPress}
            style={{ zIndex: 10 }}
        >
            <Animated.View style={[styles.tabWrapper, tabStyle]}>
                <View style={styles.iconContainer}>
                    <Ionicons
                        name={isActive ? tab.iconName : tab.iconNameOutline}
                        size={24}
                        color={isActive ? colors.primary.purple : colors.neutral.gray500}
                    />
                    {badgeCount > 0 && (
                        <View style={styles.badge} />
                    )}
                </View>

                {isActive && (
                    <Animated.View style={[styles.textContainer, textStyle]}>
                        <Text numberOfLines={1} style={styles.tabLabel}>
                            {tab.label}
                        </Text>
                    </Animated.View>
                )}
            </Animated.View>
        </Pressable>
    );
});

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        bottom: 0,
        left: MARGIN_LEFT,
        width: CONTAINER_WIDTH,
        alignItems: 'center',
    },
    container: {
        width: CONTAINER_WIDTH,
        height: 64,
        borderRadius: 32,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
        shadowColor: colors.primary.purple,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 8,
    },
    tabsContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: NAV_PADDING,
    },
    slidingPill: {
        position: 'absolute',
        left: NAV_PADDING,
        height: 48,
        borderRadius: 24,
        overflow: 'hidden',
    },
    tabWrapper: {
        height: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconContainer: {
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    textContainer: {
        marginLeft: 4,
        justifyContent: 'center',
    },
    tabLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primary.purple,
    },
    badge: {
        position: 'absolute',
        top: -2,
        right: -2,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.error,
        borderWidth: 1,
        borderColor: 'white',
    },
});

CustomBottomNav.displayName = 'CustomBottomNav';
FluidTab.displayName = 'FluidTab';
