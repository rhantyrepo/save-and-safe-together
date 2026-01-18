import React, { useState, useEffect } from 'react';
import { Redirect } from 'expo-router';
import { useApp } from '../context/AppContext';
import { View, ActivityIndicator, Text, Pressable, StyleSheet, Image, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GradientBorderView } from '../components/GradientBorderView';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function Index() {
    const { session, loading, signOut } = useApp();
    const [showLogoutButton, setShowLogoutButton] = useState(false);

    // Timeout for loading - show logout after 10 seconds
    useEffect(() => {
        let timeout: NodeJS.Timeout;
        if (loading) {
            timeout = setTimeout(() => {
                setShowLogoutButton(true);
            }, 10000); // 10 seconds
        }
        return () => {
            if (timeout) clearTimeout(timeout);
        };
    }, [loading]);

    // Show loading/splash while checking auth state
    if (loading) {
        return (
            <View style={styles.container}>
                <LinearGradient
                    colors={['#E9D5FF', '#FBCFE8']}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                />

                <GradientBorderView
                    borderRadius={60}
                    borderWidth={0.8}
                    colors={gradients.primary}
                    useGlassBackground={true}
                    containerStyle={styles.logoContainer}
                    style={{ justifyContent: 'center', alignItems: 'center' }}
                >
                    <Image
                        source={require('../assets/logo.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                </GradientBorderView>

                <View style={styles.loadingInfo}>
                    <ActivityIndicator size="small" color={colors.primary.purpleDark} />
                    <Text style={styles.loadingText}>Memuat Aplikasi...</Text>
                </View>

                {showLogoutButton && (
                    <View style={styles.logoutContainer}>
                        <Text style={styles.timeoutText}>
                            Sesi login Anda mungkin bermasalah atau koneksi lambat.
                        </Text>
                        <Pressable
                            style={styles.logoutButton}
                            onPress={async () => {
                                await signOut();
                            }}
                        >
                            <Ionicons name="log-out-outline" size={20} color={colors.neutral.white} />
                            <Text style={styles.logoutButtonText}>Reset Sesi & Login Ulang</Text>
                        </Pressable>
                    </View>
                )}
            </View>
        );
    }

    // If user has session, go to dashboard
    // If no session, go to login
    return <Redirect href={session ? "/(tabs)/dashboard" : "/login"} />;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoContainer: {
        width: SCREEN_WIDTH * 0.6,
        height: SCREEN_WIDTH * 0.6,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.lg,
        flexGrow: 0,
        aspectRatio: 1,
    },
    logo: {
        width: 180,
        height: 180,
    },
    loadingInfo: {
        marginTop: spacing['2xl'],
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    loadingText: {
        fontSize: typography.fontSizes.sm,
        color: colors.primary.purpleDark,
        fontWeight: typography.fontWeights.medium as any,
    },
    logoutContainer: {
        position: 'absolute',
        bottom: 50,
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
    },
    timeoutText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray600,
        textAlign: 'center',
        marginBottom: spacing.md,
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: colors.error,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        ...shadows.sm,
    },
    logoutButtonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
    },
});
