import { Modal, View, Text, StyleSheet, Pressable, Platform, KeyboardAvoidingView } from 'react-native';
import { BlurView } from 'expo-blur';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, borderRadius, spacing, shadows, typography } from '../constants/theme';

interface CustomModalProps {
    visible: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    showCloseButton?: boolean;
}

export const CustomModal: React.FC<CustomModalProps> = ({
    visible,
    onClose,
    title,
    children,
    showCloseButton = true
}) => {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />

                <Pressable style={styles.backdrop} onPress={onClose} />

                <View style={styles.modalContainer}>
                    {/* Glass effect background */}
                    <LinearGradient
                        colors={['rgba(255, 182, 217, 0.98)', 'rgba(192, 132, 252, 0.95)', 'rgba(255, 182, 217, 0.98)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.gradientBackground}
                    />
                    <BlurView intensity={40} tint="light" style={styles.glassEffect} />

                    {/* Handle bar for visual cue */}
                    <View style={styles.handleBarContainer}>
                        <View style={styles.handleBar} />
                    </View>

                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.title}>{title}</Text>
                        {showCloseButton && (
                            <Pressable onPress={onClose} style={styles.closeButton}>
                                <Ionicons name="close" size={20} color={colors.primary.purpleDark} />
                            </Pressable>
                        )}
                    </View>

                    {/* Content */}
                    <View style={styles.content}>
                        {children}
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    modalContainer: {
        borderTopLeftRadius: borderRadius['2xl'],
        borderTopRightRadius: borderRadius['2xl'],
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        ...shadows.xl,
        maxHeight: '90%',
        overflow: 'hidden',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
    },
    gradientBackground: {
        ...StyleSheet.absoluteFillObject,
    },
    glassEffect: {
        ...StyleSheet.absoluteFillObject,
    },
    handleBarContainer: {
        alignItems: 'center',
        paddingVertical: spacing.sm,
    },
    handleBar: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(91, 33, 182, 0.3)',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(91, 33, 182, 0.15)',
    },
    title: {
        fontSize: typography.fontSizes.lg,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.primary.purpleDark,
    },
    closeButton: {
        padding: spacing.xs,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderRadius: borderRadius.full,
    },
    content: {
        padding: spacing.xl,
    },
});
