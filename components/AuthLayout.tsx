import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Dimensions,
    SafeAreaView,
    Image,
    Keyboard,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography, borderRadius, shadows, gradients } from '../constants/theme';
import { GradientBorderView } from './GradientBorderView';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface AuthLayoutProps {
    children: React.ReactNode;
    title: string;
    description?: string;
    step?: number;
    totalSteps?: number;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
    children,
    title,
    description,
    step,
    totalSteps
}) => {
    const scrollViewRef = useRef<ScrollView>(null);

    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
            (event) => {
                // Scroll to the bottom when keyboard shows to ensure form is visible
                setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 100);
            }
        );

        return () => {
            keyboardDidShowListener.remove();
        };
    }, []);

    return (
        <SafeAreaView style={styles.container}>
            <LinearGradient
                colors={['#E9D5FF', '#FBCFE8']}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
            >
                <ScrollView
                    ref={scrollViewRef}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    bounces={true}
                >
                    <View style={styles.content}>
                        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />

                        {/* Logo Section */}
                        <View style={styles.logoWrapper}>
                            <GradientBorderView
                                borderRadius={20}
                                borderWidth={0.8}
                                colors={gradients.primary}
                                useGlassBackground={true}
                                containerStyle={styles.logoGlass}
                                style={{ justifyContent: 'center', alignItems: 'center' }}
                            >
                                <Image
                                    source={require('../assets/logo.png')}
                                    style={styles.logo}
                                    resizeMode="contain"
                                />
                            </GradientBorderView>
                        </View>

                        {/* Header Section */}
                        <View style={styles.header}>
                            {step && totalSteps && (
                                <View style={styles.stepContainer}>
                                    <Text style={styles.stepText}>
                                        Langkah {step} dari {totalSteps}
                                    </Text>
                                    <View style={styles.progressBar}>
                                        <View
                                            style={[
                                                styles.progressFill,
                                                { width: `${(step / totalSteps) * 100}%` }
                                            ]}
                                        />
                                    </View>
                                </View>
                            )}

                            <Text style={styles.title}>{title}</Text>
                            {description && (
                                <Text style={styles.description}>{description}</Text>
                            )}
                        </View>

                        {/* Form/Children Section */}
                        <View style={styles.childrenContainer}>
                            {children}
                        </View>
                    </View>

                    {/* Extra space at bottom for keyboard */}
                    <View style={{ height: 50 }} />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingTop: spacing.xl,
        paddingBottom: spacing.xl,
    },
    content: {
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing['2xl'],
        paddingTop: spacing.xl,
        width: '90%',
        maxWidth: 450,
        alignSelf: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        borderRadius: 40,
        overflow: 'hidden',
        borderWidth: 0.3,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        ...shadows.md,
    },
    logoWrapper: {
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    logoGlass: {
        width: 80,
        height: 80,
        justifyContent: 'center',
        alignItems: 'center',
        flexGrow: 0,
        aspectRatio: 1,
    },
    logo: {
        width: 70,
        height: 70,
    },
    header: {
        marginBottom: spacing.lg,
        alignItems: 'center',
    },
    stepContainer: {
        marginBottom: spacing.md,
        width: '100%',
    },
    stepText: {
        fontSize: typography.fontSizes.xs,
        color: colors.neutral.gray500,
        fontWeight: typography.fontWeights.semibold as any,
        marginBottom: spacing.xs,
        textTransform: 'uppercase',
    },
    progressBar: {
        height: 6,
        backgroundColor: colors.neutral.gray100,
        borderRadius: 3,
        width: '100%',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.primary.purple,
        borderRadius: 3,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        marginBottom: spacing.xs,
        textAlign: 'center',
    },
    description: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.gray600,
        lineHeight: 20,
        textAlign: 'center',
    },
    childrenContainer: {
        width: '100%',
    },
});
