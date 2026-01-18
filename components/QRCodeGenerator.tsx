import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, G } from 'react-native-svg';

interface QRCodeProps {
    value: string;
    size?: number;
    backgroundColor?: string;
    color?: string;
}

// Simple QR Code generator using a basic algorithm
// For MVP, we'll create a visual representation. In production, use a proper QR library.
export const QRCodeGenerator: React.FC<QRCodeProps> = ({
    value,
    size = 200,
    backgroundColor = '#FFFFFF',
    color = '#000000',
}) => {
    // Generate a simple pattern based on the value
    // This is a simplified version - in production use a proper QR encoding library
    const generateMatrix = (data: string, matrixSize: number = 21): boolean[][] => {
        const matrix: boolean[][] = Array(matrixSize).fill(null).map(() => Array(matrixSize).fill(false));

        // Create a deterministic pattern from the string
        let hash = 0;
        for (let i = 0; i < data.length; i++) {
            hash = ((hash << 5) - hash) + data.charCodeAt(i);
            hash = hash & hash;
        }

        // Fill matrix with pattern
        for (let row = 0; row < matrixSize; row++) {
            for (let col = 0; col < matrixSize; col++) {
                const index = row * matrixSize + col;
                const charIndex = index % data.length;
                const charCode = data.charCodeAt(charIndex);
                matrix[row][col] = ((hash + charCode + index) % 2) === 0;
            }
        }

        // Add position markers (corners)
        const addPositionMarker = (startRow: number, startCol: number) => {
            for (let i = 0; i < 7; i++) {
                for (let j = 0; j < 7; j++) {
                    if (startRow + i < matrixSize && startCol + j < matrixSize) {
                        const isEdge = i === 0 || i === 6 || j === 0 || j === 6;
                        const isInner = i >= 2 && i <= 4 && j >= 2 && j <= 4;
                        matrix[startRow + i][startCol + j] = isEdge || isInner;
                    }
                }
            }
        };

        addPositionMarker(0, 0); // Top-left
        addPositionMarker(0, matrixSize - 7); // Top-right
        addPositionMarker(matrixSize - 7, 0); // Bottom-left

        return matrix;
    };

    const matrixSize = 21;
    const matrix = generateMatrix(value, matrixSize);
    const cellSize = size / matrixSize;

    return (
        <View style={[styles.container, { width: size, height: size, backgroundColor }]}>
            <Svg width={size} height={size}>
                <G>
                    {matrix.map((row, rowIndex) =>
                        row.map((cell, colIndex) =>
                            cell ? (
                                <Rect
                                    key={`${rowIndex}-${colIndex}`}
                                    x={colIndex * cellSize}
                                    y={rowIndex * cellSize}
                                    width={cellSize}
                                    height={cellSize}
                                    fill={color}
                                />
                            ) : null
                        )
                    )}
                </G>
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        borderRadius: 8,
        overflow: 'hidden',
        padding: 8,
    },
});
