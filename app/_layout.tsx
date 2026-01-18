import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native'; // Ensure StyleSheet is imported
import { LinearGradient } from 'expo-linear-gradient';
import { AppProvider } from '../context/AppContext';
import { AlertProvider } from '../components/CustomAlert';
import { Header } from '../components/Header';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
    const pathname = usePathname();
    const router = useRouter();

    // Determine config based on path
    const getHeaderConfig = () => {
        // Hidden on splash screen and auth screens
        if (pathname === '/' || pathname.includes('/login') || pathname.includes('/signup')) {
            return null;
        }

        const config: {
            title: string;
            showBack: boolean;
            backgroundColor: readonly [string, string, ...string[]];
            outerContainerStyle?: any;
        } = {
            title: 'Dashboard',
            showBack: false,
            backgroundColor: ['#FFD1E8', '#FFB6D9'] as const
        };

        if (pathname.includes('/social')) {
            config.title = 'Sosial';
            config.backgroundColor = ['#FFD1E8', '#FFB6D9'] as const;
        } else if (pathname.includes('/profile')) {
            config.title = 'Profil Saya';
            config.backgroundColor = ['#FFD1E8', '#FFB6D9'] as const;
        } else if (pathname.includes('/history')) {
            config.title = 'Riwayat';
            config.showBack = true;
        } else if (pathname.includes('/scan-qr')) {
            config.title = 'Scan QR';
            config.showBack = true;
            config.outerContainerStyle = { backgroundColor: '#111827' }; // colors.neutral.gray900
        } else if (pathname.includes('/group/') || pathname.includes('/create-group')) {
            // Hide global header for group details as they have their own
            return null;
        } else if (pathname.includes('/user/')) {
            config.title = 'Profil';
            config.showBack = true;
        } else if (pathname.includes('/notifications')) {
            config.title = 'Notifikasi';
            config.showBack = true;
        } else if (pathname.includes('/forgot-password')) {
            config.title = 'Reset Password';
            config.showBack = true;
        } else if (pathname.includes('/edit-profile')) {
            config.title = 'Edit Profil';
            config.showBack = true;
        } else if (pathname.includes('/group/')) {
            // Group detail pages might deserve a header or manage their own?
            // User didn't specify. Assuming "Dashboard" stack defaults or dedicated group header.
            // If group pages use "Stack.Screen options={{headerShown: false}}", they might want full screen.
            // But if we put Header here, it overlays everything.
            // For now, let's keep it visible with 'Detail Grup' or something generic, or hide it if complex.
            // Actually, Group pages usually have their own immersive headers with images.
            // I should prob hide it or use a transparent one.
            // For safety based on user request "headbar to be doesnt affected by any animation",
            // likely they want it EVERYWHERE.
            // But Group Detail pages usually scroll over header.
            // Let's stick to the requested pages.
            // If path is NOT one of the above known ones, maybe hide or default?
            // "Default / Dashboard" covers root "/"

            // Refinement: If it's a sub-page not listed, show back?
            if (pathname.includes('/group')) {
                config.title = 'Detail Grup';
                config.showBack = true;
            } else if (pathname.includes('/create-group')) {
                config.title = 'Buat Grup';
                config.showBack = true;
            }
        }

        return config;
    };

    const headerConfig = getHeaderConfig();

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            {headerConfig && (
                <LinearGradient
                    colors={headerConfig.backgroundColor}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                />
            )}
            <AppProvider>
                <AlertProvider>
                    <StatusBar style="dark" />

                    {/* Global Static Header */}
                    {headerConfig && (
                        <Header
                            title={headerConfig.title}
                            showBack={headerConfig.showBack}
                            backgroundColor={headerConfig.backgroundColor}
                            onNotificationPress={() => router.push('/notifications')}
                            outerContainerStyle={headerConfig.outerContainerStyle}
                        />
                    )}

                    <Stack
                        screenOptions={{
                            headerShown: false,
                            contentStyle: { backgroundColor: 'transparent' }
                        }}
                        initialRouteName="index"
                    >
                        <Stack.Screen name="index" />
                        <Stack.Screen name="login" />
                        <Stack.Screen name="(tabs)" />
                        <Stack.Screen name="signup/step1" />
                        <Stack.Screen name="signup/step2" />
                        <Stack.Screen name="signup/step3" />
                        <Stack.Screen name="signup/step4" />
                        <Stack.Screen name="edit-profile" />
                        <Stack.Screen name="create-group" />
                        <Stack.Screen name="group/[id]/index" />
                        <Stack.Screen name="group/[id]/edit" />
                        <Stack.Screen name="group/[id]/withdraw" />
                        <Stack.Screen name="history" />
                        <Stack.Screen name="notifications" />
                        <Stack.Screen name="scan-qr" />
                        <Stack.Screen name="user/[id]" />
                        <Stack.Screen name="verify-contribution/[id]" />
                        <Stack.Screen name="approve-distribution/[groupId]" />
                    </Stack>
                </AlertProvider>
            </AppProvider>
        </GestureHandlerRootView>
    );
}
