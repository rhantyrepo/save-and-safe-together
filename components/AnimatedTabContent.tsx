import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { usePathname } from 'expo-router';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    Easing,
    interpolate,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface AnimatedTabContentProps {
    children: React.ReactNode;
}

// Map paths to tab indices
const getTabIndex = (pathname: string): number => {
    if (pathname.includes('/social')) return 1;
    if (pathname.includes('/profile')) return 2;
    return 0; // dashboard
};

export const AnimatedTabContent: React.FC<AnimatedTabContentProps> = ({ children }) => {
    const pathname = usePathname();
    const currentIndex = getTabIndex(pathname);
    const prevIndexRef = useRef(currentIndex);

    // Animation progress (0 = entering, 1 = settled)
    const progress = useSharedValue(1);
    // Direction: -1 = coming from left, 1 = coming from right
    const direction = useSharedValue(0);

    useEffect(() => {
        const prevIndex = prevIndexRef.current;
        if (prevIndex !== currentIndex) {
            // Determine direction based on index change
            direction.value = currentIndex > prevIndex ? 1 : -1;

            // Reset progress and animate in
            progress.value = 0;
            progress.value = withTiming(1, {
                duration: 380, // Matches MOVE_TIME in CustomBottomNav
                easing: Easing.bezier(0.4, 0, 0.2, 1), // Material standard to match nav
            });

            prevIndexRef.current = currentIndex;
        }
    }, [currentIndex]);

    const animatedStyle = useAnimatedStyle(() => {
        // Slide in from the direction of navigation
        const translateX = interpolate(
            progress.value,
            [0, 1],
            [direction.value * SCREEN_WIDTH * 0.15, 0] // 15% of screen for subtle slide
        );

        const opacity = interpolate(
            progress.value,
            [0, 0.5, 1],
            [0.5, 0.9, 1]
        );

        return {
            transform: [{ translateX }],
            opacity,
        };
    });

    return (
        <Animated.View style={[styles.container, animatedStyle]}>
            {children}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
