import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { colors, typography, borderRadius } from '../constants/theme';

interface AvatarProps {
    avatarUrl?: string | null;
    name: string;
    size?: number;
}

export const Avatar: React.FC<AvatarProps> = ({ avatarUrl, name, size = 40 }) => {
    const initial = name?.charAt(0)?.toUpperCase() || '?';

    // Generate a consistent color based on the name
    const getColorFromName = (name: string) => {
        const colors = [
            '#8B5CF6', // purple
            '#3B82F6', // blue
            '#10B981', // green
            '#F59E0B', // amber
            '#EF4444', // red
            '#EC4899', // pink
            '#6366F1', // indigo
            '#14B8A6', // teal
        ];
        const index = name.charCodeAt(0) % colors.length;
        return colors[index];
    };

    const backgroundColor = getColorFromName(name);

    if (avatarUrl) {
        return (
            <Image
                source={{ uri: avatarUrl }}
                style={[
                    styles.avatar,
                    {
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                    },
                ]}
            />
        );
    }

    return (
        <View
            style={[
                styles.avatarPlaceholder,
                {
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor,
                },
            ]}
        >
            <Text
                style={[
                    styles.avatarText,
                    {
                        fontSize: size * 0.4,
                    },
                ]}
            >
                {initial}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    avatar: {
        backgroundColor: colors.neutral.gray200,
    },
    avatarPlaceholder: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: colors.neutral.white,
        fontWeight: typography.fontWeights.bold as any,
    },
});
