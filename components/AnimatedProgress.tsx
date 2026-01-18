import React, { useEffect, memo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, borderRadius, animations } from '../constants/theme';

interface AnimatedProgressProps {
    progress: number; // 0-100
    height?: number;
    style?: ViewStyle;
    showParticles?: boolean; // Disable on older devices for performance
}

// Memoized for performance - only re-renders when progress changes
export const AnimatedProgress = memo<AnimatedProgressProps>(({
    progress,
    height = 12,
    style,
    showParticles = true, // Can be disabled for performance
}) => {
    const progressWidth = useSharedValue(0);
    const particleOpacity = useSharedValue(0);

    useEffect(() => {
        // Use timing instead of spring for non-bouncy transition
        progressWidth.value = withTiming(progress, {
            duration: 800,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1), // Default ease
        });

        // Show particles effect when reaching milestones
        if (progress % 25 === 0 && progress > 0 && showParticles) {
            particleOpacity.value = withTiming(1, { duration: 200 }, () => {
                particleOpacity.value = withTiming(0, { duration: 300 });
            });
        }
    }, [progress, showParticles]);

    const animatedStyle = useAnimatedStyle(() => ({
        width: `${progressWidth.value}%`,
    }));

    const particleStyle = useAnimatedStyle(() => ({
        opacity: particleOpacity.value,
    }));

    // Determine gradient based on progress
    const getGradientColors = (): readonly [string, string, ...string[]] => {
        if (progress >= 100) return ['#10B981', '#059669']; // Green (success)
        if (progress >= 75) return ['#FBBF24', '#F59E0B']; // Gold
        return ['#FFB6D9', '#C084FC']; // Pink-purple
    };

    return (
        <View style={[styles.container, { height }, style]}>
            {/* Background track */}
            <View style={[styles.track, { height }]} />

            {/* Animated progress fill */}
            <Animated.View style={[styles.fillContainer, { height }, animatedStyle]}>
                <LinearGradient
                    colors={getGradientColors()}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.fill}
                />
            </Animated.View>

            {/* Particle effect at milestones - only if showParticles is true */}
            {showParticles && (
                <Animated.View style={[styles.particles, particleStyle]}>
                    <View style={styles.particle} />
                    <View style={[styles.particle, styles.particleDelayed]} />
                </Animated.View>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        width: '100%',
        position: 'relative',
        borderRadius: borderRadius.full,
        overflow: 'hidden',
    },
    track: {
        width: '100%',
        backgroundColor: colors.neutral.gray200,
        borderRadius: borderRadius.full,
    },
    fillContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        borderRadius: borderRadius.full,
        overflow: 'hidden',
    },
    fill: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    particles: {
        position: 'absolute',
        right: 0,
        top: '50%',
        flexDirection: 'row',
        gap: 4,
    },
    particle: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.primary.gold,
    },
    particleDelayed: {
        opacity: 0.6,
    },
});

AnimatedProgress.displayName = 'AnimatedProgress';
