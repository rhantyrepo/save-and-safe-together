import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, typography, borderRadius } from '../constants/theme';

interface DatePickerProps {
    value: Date;
    onChange: (date: Date) => void;
    label?: string;
    placeholder?: string;
    mode?: 'date' | 'time' | 'datetime';
}

export const DatePicker: React.FC<DatePickerProps> = ({
    value,
    onChange,
    label,
    placeholder = 'Pilih Tanggal',
    mode = 'date'
}) => {
    const [show, setShow] = useState(false);

    const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        const currentDate = selectedDate || value;
        setShow(Platform.OS === 'ios');
        onChange(currentDate);
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    };

    return (
        <View style={styles.container}>
            {label && <Text style={styles.label}>{label}</Text>}

            <Pressable
                style={styles.pickerButton}
                onPress={() => setShow(true)}
            >
                <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={colors.neutral.gray400}
                    style={styles.icon}
                />
                <Text style={[styles.dateText, !value && styles.placeholder]}>
                    {value ? formatDate(value) : placeholder}
                </Text>
            </Pressable>

            {show && (
                <DateTimePicker
                    testID="dateTimePicker"
                    value={value || new Date()}
                    mode={mode}
                    is24Hour={true}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={handleDateChange}
                    maximumDate={new Date()} // Can't select future date for birth date
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    label: {
        fontSize: typography.fontSizes.sm,
        fontWeight: typography.fontWeights.semibold as any,
        color: colors.neutral.gray700,
        marginBottom: spacing.xs,
        marginLeft: 4,
    },
    pickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.neutral.gray50,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: colors.neutral.gray200,
        paddingHorizontal: spacing.md,
        height: 50,
    },
    icon: {
        marginRight: spacing.sm,
    },
    dateText: {
        fontSize: typography.fontSizes.base,
        color: colors.neutral.gray900,
    },
    placeholder: {
        color: colors.neutral.gray400,
    },
});
