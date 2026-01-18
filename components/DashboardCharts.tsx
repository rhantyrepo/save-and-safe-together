import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated, Easing, PanResponder } from 'react-native';
import Svg, { Path, Rect, Defs, LinearGradient, Stop, Circle, Line, G } from 'react-native-svg';
import { colors, typography, spacing, borderRadius, shadows } from '../constants/theme';
import { formatCurrencyCompact } from '../utils/currency';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ChartProps {
    data: number[];
    labels: string[];
    height?: number;
    color?: string;
}

export const SimpleLineChart = ({ data, labels, height = 150, color = colors.primary.purple }: ChartProps) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.8, duration: 800, easing: Easing.out(Easing.ease), useNativeDriver: false }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 800, easing: Easing.in(Easing.ease), useNativeDriver: false }),
            ])
        ).start();
    }, [pulseAnim]);

    if (data.length === 0) return null;

    const chartWidth = SCREEN_WIDTH - spacing.md * 4;
    const maxVal = Math.max(...data, 1);
    const minVal = Math.min(...data);
    const range = maxVal - minVal || 1;

    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * chartWidth;
        const y = height - ((val - minVal) / range) * (height - 20) - 10;
        return { x, y };
    });

    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const curr = points[i];
        const next = points[i + 1];
        const cp1x = curr.x + (next.x - curr.x) / 2;
        pathD += ` C ${cp1x} ${curr.y}, ${cp1x} ${next.y}, ${next.x} ${next.y}`;
    }

    const areaD = `${pathD} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;
    const lastPoint = points[points.length - 1];

    const handleTouch = (evt: any) => {
        const x = evt.nativeEvent.locationX;
        const index = Math.round((x / chartWidth) * (data.length - 1));
        if (index >= 0 && index < data.length) {
            setSelectedIndex(index);
        }
    };

    const selectedPoint = selectedIndex !== null ? points[selectedIndex] : null;

    return (
        <View style={styles.container}>
            <View style={{ height, width: chartWidth }}>
                <Svg
                    height={height}
                    width={chartWidth}
                    onStartShouldSetResponder={() => true}
                    onMoveShouldSetResponder={() => true}
                    onResponderGrant={handleTouch}
                    onResponderMove={handleTouch}
                    onResponderRelease={() => setSelectedIndex(null)}
                >
                    <Defs>
                        <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor={color} stopOpacity="0.3" />
                            <Stop offset="1" stopColor={color} stopOpacity="0" />
                        </LinearGradient>
                    </Defs>
                    <Path d={areaD} fill="url(#areaGradient)" />
                    <Path d={pathD} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />

                    {/* Interactive Selection Elements */}
                    {selectedIndex !== null && selectedPoint && (
                        <G>
                            <Line
                                x1={selectedPoint.x}
                                y1={0}
                                x2={selectedPoint.x}
                                y2={height}
                                stroke={color}
                                strokeWidth="1"
                                strokeDasharray="4, 4"
                            />
                            <Circle
                                cx={selectedPoint.x}
                                cy={selectedPoint.y}
                                r={6}
                                fill={color}
                                stroke={colors.neutral.white}
                                strokeWidth="2"
                            />

                            {/* Tooltip */}
                            <G transform={`translate(${Math.max(10, Math.min(chartWidth - 90, selectedPoint.x - 40))}, ${Math.max(0, selectedPoint.y - 45)})`}>
                                <Rect
                                    width={80}
                                    height={35}
                                    rx={8}
                                    fill={colors.neutral.white}
                                    stroke={color}
                                    strokeWidth={1}
                                    {...shadows.sm}
                                />
                                <Text
                                    style={{
                                        position: 'absolute',
                                        width: 80,
                                        textAlign: 'center',
                                        fontSize: 8,
                                        fontWeight: 'bold',
                                        color: colors.neutral.gray500,
                                        top: 4
                                    }}
                                >
                                    {labels[selectedIndex]}
                                </Text>
                                <Text
                                    style={{
                                        position: 'absolute',
                                        width: 80,
                                        textAlign: 'center',
                                        fontSize: 10,
                                        fontWeight: 'bold',
                                        color: color,
                                        top: 16
                                    }}
                                >
                                    {formatCurrencyCompact(data[selectedIndex])}
                                </Text>
                            </G>
                        </G>
                    )}

                    {/* Pulsing Dot on the last data point (only if not selecting) */}
                    {selectedIndex === null && (
                        <G>
                            <AnimatedCircle
                                cx={lastPoint.x}
                                cy={lastPoint.y}
                                r={pulseAnim.interpolate({ inputRange: [1, 1.8], outputRange: [4, 10] })}
                                fill={color}
                                opacity={pulseAnim.interpolate({ inputRange: [1, 1.8], outputRange: [0.6, 0] })}
                            />
                            <Circle cx={lastPoint.x} cy={lastPoint.y} r={5} fill={color} />
                            <Circle cx={lastPoint.x} cy={lastPoint.y} r={3} fill={colors.neutral.white} />
                        </G>
                    )}
                </Svg>
            </View>
            <View style={styles.labelsContainer}>
                {labels.map((label, i) => (
                    <Text key={i} style={styles.label}>{label}</Text>
                ))}
            </View>
        </View>
    );
};

export const SimpleBarChart = ({ data, labels, height = 150, color = colors.primary.pink }: ChartProps) => {
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

    if (data.length === 0) return null;

    const chartWidth = SCREEN_WIDTH - spacing.md * 4;
    const maxVal = Math.max(...data, 1);
    const barWidth = (chartWidth / data.length) * 0.6;
    const spacingWidth = (chartWidth / data.length) * 0.4;

    const handleTouch = (evt: any) => {
        const x = evt.nativeEvent.locationX;
        const index = Math.floor(x / (barWidth + spacingWidth));
        if (index >= 0 && index < data.length) {
            setSelectedIndex(index);
        }
    };

    return (
        <View style={styles.container}>
            <View style={{ height, width: chartWidth, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Svg
                    height={height}
                    width={chartWidth}
                    onStartShouldSetResponder={() => true}
                    onMoveShouldSetResponder={() => true}
                    onResponderGrant={handleTouch}
                    onResponderMove={handleTouch}
                    onResponderRelease={() => setSelectedIndex(null)}
                >
                    {data.map((val, i) => {
                        const barHeight = (val / maxVal) * (height - 30);
                        const x = i * (barWidth + spacingWidth) + spacingWidth / 2;
                        const y = height - barHeight;
                        const isSelected = selectedIndex === i;

                        return (
                            <G key={i}>
                                <Rect
                                    x={x}
                                    y={y}
                                    width={barWidth}
                                    height={barHeight}
                                    fill={color}
                                    rx={4}
                                    opacity={selectedIndex === null || isSelected ? 1 : 0.3}
                                />

                                {isSelected && (
                                    <G transform={`translate(${Math.max(0, Math.min(chartWidth - 70, x + barWidth / 2 - 35))}, ${y - 45})`}>
                                        <Rect
                                            width={70}
                                            height={35}
                                            rx={8}
                                            fill={colors.neutral.white}
                                            stroke={color}
                                            strokeWidth={1}
                                            {...shadows.sm}
                                        />
                                        <Text
                                            style={{
                                                position: 'absolute',
                                                width: 70,
                                                textAlign: 'center',
                                                fontSize: 8,
                                                fontWeight: 'bold',
                                                color: colors.neutral.gray500,
                                                top: 4
                                            }}
                                        >
                                            {labels[i]}
                                        </Text>
                                        <Text
                                            style={{
                                                position: 'absolute',
                                                width: 70,
                                                textAlign: 'center',
                                                fontSize: 10,
                                                fontWeight: 'bold',
                                                color: color,
                                                top: 16
                                            }}
                                        >
                                            {formatCurrencyCompact(val)}
                                        </Text>
                                    </G>
                                )}
                            </G>
                        );
                    })}
                </Svg>
            </View>
            <View style={styles.labelsContainer}>
                {labels.map((label, i) => (
                    <Text key={i} style={styles.label}>{label}</Text>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: spacing.md,
        alignItems: 'center',
    },
    labelsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: SCREEN_WIDTH - spacing.md * 4,
        marginTop: spacing.xs,
    },
    label: {
        fontSize: 10,
        color: colors.neutral.gray500,
        textAlign: 'center',
    },
});
