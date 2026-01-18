import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { View, Text, StyleSheet, Modal, Pressable } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';

interface AlertButton {
    text: string;
    onPress?: () => void;
    style?: 'default' | 'cancel' | 'destructive';
}

interface AlertConfig {
    title: string;
    message?: string;
    buttons?: AlertButton[];
    icon?: 'success' | 'error' | 'warning' | 'info';
}

interface AlertContextType {
    showAlert: (config: AlertConfig) => void;
    hideAlert: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const useAlert = () => {
    const context = useContext(AlertContext);
    if (!context) throw new Error('useAlert must be used within AlertProvider');
    return context;
};

export const AlertProvider = ({ children }: { children: ReactNode }) => {
    const [visible, setVisible] = useState(false);
    const [config, setConfig] = useState<AlertConfig | null>(null);

    const showAlert = useCallback((alertConfig: AlertConfig) => {
        setConfig(alertConfig);
        setVisible(true);
    }, []);

    const hideAlert = useCallback(() => {
        setVisible(false);
        setConfig(null);
    }, []);

    const handleButtonPress = (button: AlertButton) => {
        hideAlert();
        if (button.onPress) {
            // Slight delay to let modal close first
            setTimeout(() => button.onPress!(), 100);
        }
    };

    const getIconName = (): keyof typeof Ionicons.glyphMap => {
        switch (config?.icon) {
            case 'success': return 'checkmark-circle';
            case 'error': return 'close-circle';
            case 'warning': return 'warning';
            case 'info': return 'information-circle';
            default: return 'information-circle';
        }
    };

    const getIconColor = () => {
        switch (config?.icon) {
            case 'success': return colors.success;
            case 'error': return colors.error;
            case 'warning': return colors.primary.gold;
            case 'info': return colors.primary.purple;
            default: return colors.primary.purple;
        }
    };

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert }}>
            {children}
            <Modal
                visible={visible}
                transparent
                animationType="fade"
                onRequestClose={hideAlert}
            >
                <Pressable style={styles.overlay} onPress={hideAlert}>
                    <Pressable style={styles.container} onPress={e => e.stopPropagation()}>
                        {config?.icon && (
                            <View style={[styles.iconContainer, { backgroundColor: `${getIconColor()}20` }]}>
                                <Ionicons name={getIconName()} size={32} color={getIconColor()} />
                            </View>
                        )}

                        <Text style={styles.title}>{config?.title}</Text>

                        {config?.message && (
                            <Text style={styles.message}>{config.message}</Text>
                        )}

                        <View style={styles.buttons}>
                            {(config?.buttons || [{ text: 'OK' }]).map((button, index) => {
                                const isDestructive = button.style === 'destructive';
                                const isCancel = button.style === 'cancel';

                                return (
                                    <Pressable
                                        key={index}
                                        style={[
                                            styles.button,
                                            isCancel && styles.buttonCancel,
                                            isDestructive && styles.buttonDestructive,
                                            !isCancel && !isDestructive && styles.buttonPrimary,
                                        ]}
                                        onPress={() => handleButtonPress(button)}
                                    >
                                        <Text style={[
                                            styles.buttonText,
                                            isCancel && styles.buttonTextCancel,
                                            isDestructive && styles.buttonTextDestructive,
                                        ]}>
                                            {button.text}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </AlertContext.Provider>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.lg,
    },
    container: {
        backgroundColor: colors.neutral.white,
        borderRadius: borderRadius.xl,
        padding: spacing.xl,
        width: '100%',
        maxWidth: 320,
        alignItems: 'center',
        ...shadows.lg,
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.md,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
        textAlign: 'center',
        marginBottom: spacing.sm,
    },
    message: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray600,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: spacing.lg,
    },
    buttons: {
        width: '100%',
        gap: spacing.sm,
    },
    button: {
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
    },
    buttonPrimary: {
        backgroundColor: colors.primary.purple,
    },
    buttonCancel: {
        backgroundColor: colors.neutral.gray100,
    },
    buttonDestructive: {
        backgroundColor: colors.error,
    },
    buttonText: {
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.white,
    },
    buttonTextCancel: {
        color: colors.neutral.gray700,
    },
    buttonTextDestructive: {
        color: colors.neutral.white,
    },
});
