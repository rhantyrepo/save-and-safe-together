import React, { useRef, useState, useEffect } from 'react';
import { View, TextInput, StyleSheet, NativeSyntheticEvent, TextInputKeyPressEventData } from 'react-native';
import { colors, spacing, typography, borderRadius, gradients } from '../constants/theme';
import { GradientBorderView } from './GradientBorderView';

interface OtpInputProps {
    value: string;
    onChangeText: (text: string) => void;
    totalFields?: number;
}

export const OtpInput: React.FC<OtpInputProps> = ({
    value,
    onChangeText,
    totalFields = 6
}) => {
    const inputs = useRef<TextInput[]>([]);
    const [otpValues, setOtpValues] = useState<string[]>(Array(totalFields).fill(''));

    useEffect(() => {
        // Sync external value to internal array if needed
        if (value.length === 0) {
            setOtpValues(Array(totalFields).fill(''));
        }
    }, [value]);

    const handleTextChange = (text: string, index: number) => {
        const newValues = [...otpValues];

        // Handle paste or multi-character input
        if (text.length > 1) {
            const pastedText = text.substring(0, totalFields).split('');
            pastedText.forEach((char, i) => {
                if (index + i < totalFields) {
                    newValues[index + i] = char;
                }
            });
            setOtpValues(newValues);
            onChangeText(newValues.join(''));

            // Focus last filled or next empty
            const nextIdx = Math.min(index + pastedText.length, totalFields - 1);
            inputs.current[nextIdx]?.focus();
            return;
        }

        newValues[index] = text;
        setOtpValues(newValues);
        onChangeText(newValues.join(''));

        if (text && index < totalFields - 1) {
            inputs.current[index + 1]?.focus();
        }
    };

    const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
        if (e.nativeEvent.key === 'Backspace' && !otpValues[index] && index > 0) {
            inputs.current[index - 1]?.focus();
            const newValues = [...otpValues];
            newValues[index - 1] = '';
            setOtpValues(newValues);
            onChangeText(newValues.join(''));
        }
    };

    return (
        <View style={styles.container}>
            {otpValues.map((val, idx) => (
                <GradientBorderView
                    key={idx}
                    borderRadius={borderRadius.md}
                    borderWidth={0.8}
                    colors={val ? gradients.primary : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.2)']}
                    style={{ backgroundColor: 'transparent' }}
                >
                    <TextInput
                        ref={(ref) => { inputs.current[idx] = ref!; }}
                        style={[
                            styles.input,
                            val ? styles.inputFilled : styles.inputEmpty
                        ]}
                        value={val}
                        onChangeText={(text) => handleTextChange(text, idx)}
                        onKeyPress={(e) => handleKeyPress(e, idx)}
                        keyboardType="number-pad"
                        maxLength={idx === 0 ? 6 : 1} // Allow paste on first field
                        textAlign="center"
                        autoFocus={idx === 0}
                        selectionColor={colors.primary.purple}
                    />
                </GradientBorderView>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginVertical: spacing.lg,
    },
    input: {
        width: 45,
        height: 55,
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
        borderRadius: borderRadius.md,
        fontSize: typography.fontSizes.xl,
        fontWeight: typography.fontWeights.bold as any,
        color: colors.neutral.gray900,
    },
    inputFilled: {
        borderColor: colors.primary.purple,
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
    },
    inputEmpty: {
        borderColor: 'rgba(255, 255, 255, 0.4)',
    },
});
