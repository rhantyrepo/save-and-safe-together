import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients, borderRadius as themeBorderRadius } from '../constants/theme';

interface GradientBorderViewProps {
    children: React.ReactNode;
    borderRadius?: number;
    borderWidth?: number;
    style?: ViewStyle;
    containerStyle?: ViewStyle;
    colors?: readonly [string, string, ...string[]];
    useGlassBackground?: boolean;
}

export const GradientBorderView: React.FC<GradientBorderViewProps> = ({
    children,
    borderRadius = themeBorderRadius.lg,
    borderWidth = 1.0,
    style,
    containerStyle,
    colors = gradients.primary,
    useGlassBackground = false
}) => {
    return (
        <LinearGradient
            colors={colors}
            style={[
                {
                    padding: borderWidth,
                    borderRadius: borderRadius
                },
                containerStyle
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
        >
            <View
                style={[
                    {
                        borderRadius: borderRadius - borderWidth,
                        backgroundColor: useGlassBackground ? 'rgba(255, 255, 255, 0.4)' : '#FFFFFF',
                        overflow: 'hidden',
                    },
                    style
                ]}
            >
                {children}
            </View>
        </LinearGradient>
    );
};
