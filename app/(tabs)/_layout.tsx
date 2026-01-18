import { Slot, usePathname, useRouter } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CustomBottomNav } from '../../components/CustomBottomNav';
import { FloatingActionButton } from '../../components/FloatingActionButton';
import { AnimatedTabContent } from '../../components/AnimatedTabContent';
import { colors } from '../../constants/theme';

export default function TabsLayout() {

    return (
        <SafeAreaProvider>
            <View style={styles.container}>
                {/* Page content with slide animation */}
                <AnimatedTabContent>
                    <View style={styles.content}>
                        <Slot />
                    </View>
                </AnimatedTabContent>

                {/* Bottom bar container - nav + FAB side by side */}
                <CustomBottomNav />
                <FloatingActionButton />
            </View>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    content: {
        flex: 1,
    },
});
