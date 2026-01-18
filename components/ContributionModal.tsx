import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Group } from '../types';
import { formatCurrency } from '../utils/currency';

interface ContributionModalProps {
    visible: boolean;
    onClose: () => void;
    group: Group;
    onContribute: (amount: number) => void;
}

const PRESET_AMOUNTS = [20000, 50000, 100000, 200000];

export const ContributionModal = ({ visible, onClose, group, onContribute }: ContributionModalProps) => {
    const [amount, setAmount] = useState('');

    const handlePresetPress = (value: number) => {
        setAmount(value.toString());
    };

    const handleSubmit = () => {
        const value = parseInt(amount.replace(/[^0-9]/g, ''));
        if (value > 0) {
            onContribute(value);
            setAmount('');
            onClose();
        }
    };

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
                <Pressable style={styles.backdrop} onPress={onClose} />

                <LinearGradient
                    colors={['rgba(255, 182, 217, 0.9)', 'rgba(192, 132, 252, 0.85)', 'rgba(255, 182, 217, 0.9)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.content}
                >
                    <View style={styles.header}>
                        <Text style={styles.title}>Setor Tabungan</Text>
                        <Pressable onPress={onClose}>
                            <Ionicons name="close" size={24} color={colors.neutral.white} />
                        </Pressable>
                    </View>

                    <Text style={styles.groupName}>Ke: {group.name}</Text>

                    <Text style={styles.label}>Nominal Setoran</Text>
                    <View style={styles.inputContainer}>
                        <Text style={styles.currencyPrefix}>Rp</Text>
                        <TextInput
                            style={styles.input}
                            value={amount}
                            onChangeText={setAmount}
                            keyboardType="numeric"
                            placeholder="0"
                            placeholderTextColor="rgba(255,255,255,0.3)"
                            autoFocus
                        />
                    </View>

                    <View style={styles.presets}>
                        {PRESET_AMOUNTS.map(val => (
                            <Pressable
                                key={val}
                                style={styles.presetButton}
                                onPress={() => handlePresetPress(val)}
                            >
                                <Text style={styles.presetText}>{formatCurrency(val)}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <Pressable style={styles.submitButton} onPress={handleSubmit}>
                        <Text style={styles.submitText}>Konfirmasi Setoran</Text>
                    </Pressable>
                </LinearGradient>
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
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    content: {
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        padding: spacing.lg,
        ...shadows.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    title: {
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    groupName: {
        fontSize: typography.fontSizes.sm,
        color: 'rgba(255,255,255,0.7)',
        marginBottom: spacing.lg,
    },
    label: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: 'rgba(255,255,255,0.9)',
        marginBottom: spacing.xs,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'rgba(255,255,255,0.3)',
        marginBottom: spacing.lg,
        paddingVertical: spacing.sm,
    },
    currencyPrefix: {
        fontSize: typography.fontSizes['2xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
        marginRight: spacing.sm,
    },
    input: {
        flex: 1,
        fontSize: typography.fontSizes['2xl'],
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.white,
    },
    presets: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.xl,
    },
    presetButton: {
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.md,
        borderRadius: borderRadius.full,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    presetText: {
        fontSize: typography.fontSizes.sm,
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.medium as any,
    },
    submitButton: {
        backgroundColor: colors.neutral.white,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
    },
    submitText: {
        color: colors.primary.purple,
        fontSize: typography.fontSizes.base,
        fontWeight: typography.fontWeights.semibold as any,
    },
});
