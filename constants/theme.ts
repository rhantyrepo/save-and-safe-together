// Performance-optimized design system for premium UI
// Multi-layer shadows and gradients are pre-defined for reusability

export const colors = {
    // Primary palette (calm finance theme)
    primary: {
        pink: '#FFB6D9',
        pinkLight: '#FFE4F0',
        pinkDark: '#FF85C0',
        softPink: '#FFD1E8', // Requested soft pink
        lavender: '#E6E6FA', // Requested lavender
        purple: '#C084FC',
        purpleDark: '#9333EA',
        gold: '#FBBF24',
    },

    // Neutrals with depth
    neutral: {
        white: '#FFFFFF',
        gray50: '#F9FAFB',
        gray100: '#F3F4F6',
        gray200: '#E5E7EB',
        gray300: '#D1D5DB',
        gray400: '#9CA3AF',
        gray500: '#6B7280',
        gray600: '#4B5563',
        gray700: '#374151',
        gray800: '#1F2937',
        gray900: '#111827',
    },

    // Semantic colors
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',

    // Glassmorphism overlays
    glass: {
        light: 'rgba(255, 255, 255, 0.7)',
        medium: 'rgba(255, 255, 255, 0.5)',
        dark: 'rgba(0, 0, 0, 0.15)',
    },
};

// Pre-defined gradients for performance (reuse instead of creating new)
export const gradients = {
    primary: ['#C084FC', '#FFB6D9'] as const, // Light Purple to Light Pink
    holographic: ['#C084FC', '#FFB6D9', '#E9D5FF'] as const,
    gold: ['#FBBF24', '#F59E0B'] as const,
    success: ['#10B981', '#059669'] as const,
    subtle: ['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.4)'] as const,
    profileHeader: ['#FFD1E8', '#E6E6FA'] as const, // Soft pink to lavender
    card: ['#C084FC', '#FFB6D9'] as const, // Light Purple to Light Pink (Global theme)
};

// Typography scale (performance: defined once, reused everywhere)
export const typography = {
    fontSizes: {
        xs: 12,
        sm: 14,
        base: 16,
        lg: 18,
        xl: 20,
        '2xl': 24,
        '3xl': 30,
        '4xl': 36,
    },
    fontWeights: {
        regular: '400' as const,
        medium: '500' as const,
        semibold: '600' as const,
        bold: '700' as const,
    },
    lineHeights: {
        tight: 1.2,
        normal: 1.5,
        relaxed: 1.75,
    },
};

// Spacing system (8px grid for consistency)
export const spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    '2xl': 48,
    '3xl': 64,
};

// Border radius (iOS-like softness)
export const borderRadius = {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    '2xl': 32,
    full: 9999,
};

// Shadow system (multi-layer for depth, but optimized)
// Performance note: Use sparingly, shadows can be expensive on older devices
export const shadows = {
    sm: {
        shadowColor: colors.primary.purple,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    md: {
        shadowColor: colors.primary.pink,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    lg: {
        shadowColor: colors.primary.pink,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 8,
    },
    xl: {
        shadowColor: colors.primary.purple,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.12,
        shadowRadius: 30,
        elevation: 12,
    },
};

// Animation timing (iOS-like spring physics)
export const animations = {
    timing: {
        fast: 200,
        base: 300,
        slow: 500,
    },
    spring: {
        damping: 15,
        mass: 1,
        stiffness: 150,
    },
};

// Layout constants
export const layout = {
    bottomNavHeight: 52,
    bottomNavWidth: 220,
    topBarHeight: 60,
    fabSize: 48,
    screenPadding: spacing.md,
};
