// Currency formatting utilities for IDR
export const formatCurrency = (amount: number): string => {
    return `Rp ${amount.toLocaleString('id-ID')}`;
};

export const formatCurrencyCompact = (amount: number): string => {
    if (amount >= 1000000000) {
        return `Rp ${(amount / 1000000000).toFixed(1)}M`;
    } else if (amount >= 1000000) {
        return `Rp ${(amount / 1000000).toFixed(1)}jt`;
    } else if (amount >= 1000) {
        return `Rp ${(amount / 1000).toFixed(0)}rb`;
    }
    return formatCurrency(amount);
};

export const parseCurrency = (value: string): number => {
    return parseInt(value.replace(/[^0-9]/g, ''), 10) || 0;
};
