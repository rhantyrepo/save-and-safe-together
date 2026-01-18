import { User, Group, Transaction, FriendRequest, Achievement, GroupMember, GroupMedia } from '../types';

// Mock user data
export const currentUser: User = {
    id: '1',
    name: 'Budi Santoso',
    age: 28,
    gender: 'Laki-laki',
    avatar: 'https://i.pravatar.cc/150?img=12',
    paymentMethod: {
        type: 'bank',
        provider: 'BCA',
        accountNumber: '1234567890',
        accountName: 'Budi Santoso',
    },
};

// Mock friends
export const mockFriends: User[] = [
    {
        id: '2',
        name: 'Siti Rahayu',
        age: 25,
        gender: 'Perempuan',
        avatar: 'https://i.pravatar.cc/150?img=5',
        isOnline: true,
        paymentMethod: { type: 'ewallet', provider: 'GoPay', accountNumber: '081234567891', accountName: 'Siti Rahayu' },
    },
    {
        id: '3',
        name: 'Ahmad Yani',
        age: 30,
        gender: 'Laki-laki',
        avatar: 'https://i.pravatar.cc/150?img=33',
        isOnline: false,
        paymentMethod: { type: 'bank', provider: 'Mandiri', accountNumber: '9876543210', accountName: 'Ahmad Yani' },
    },
    {
        id: '4',
        name: 'Dewi Lestari',
        age: 27,
        gender: 'Perempuan',
        avatar: 'https://i.pravatar.cc/150?img=9',
        isOnline: true,
        paymentMethod: { type: 'ewallet', provider: 'OVO', accountNumber: '081234567892', accountName: 'Dewi Lestari' },
    },
    {
        id: '5',
        name: 'Rudi Hartono',
        age: 32,
        gender: 'Laki-laki',
        avatar: 'https://i.pravatar.cc/150?img=15',
        isOnline: false,
        paymentMethod: { type: 'bank', provider: 'BNI', accountNumber: '1122334455', accountName: 'Rudi Hartono' },
    },
];

// Mock group members
const groupMembers1: GroupMember[] = [
    { user: currentUser, contributionAmount: 2500000, joinedAt: '2024-01-15' },
    { user: mockFriends[0], contributionAmount: 3200000, joinedAt: '2024-01-15' },
    { user: mockFriends[1], contributionAmount: 1800000, joinedAt: '2024-01-16' },
    { user: mockFriends[2], contributionAmount: 2900000, joinedAt: '2024-01-17' },
];

const groupMembers2: GroupMember[] = [
    { user: currentUser, contributionAmount: 5000000, joinedAt: '2024-02-01' },
    { user: mockFriends[3], contributionAmount: 4500000, joinedAt: '2024-02-01' },
];

// Mock group media
const groupMedia: GroupMedia[] = [
    { id: 'm1', type: 'photo', url: 'https://picsum.photos/400/300?random=1' },
    { id: 'm2', type: 'photo', url: 'https://picsum.photos/400/300?random=2' },
    { id: 'm3', type: 'photo', url: 'https://picsum.photos/400/300?random=3' },
];

// Mock groups with new status and adminPaymentMethod
export const mockGroups: Group[] = [
    {
        id: 'g1',
        name: 'Liburan Bali 2025',
        thumbnail: 'https://picsum.photos/200/200?random=10',
        currentAmount: 10400000,
        targetAmount: 15000000,
        memberCount: 4,
        isAdmin: true,
        createdAt: '2024-01-15',
        members: groupMembers1,
        media: groupMedia,
        status: 'active',
        distributionType: 'equal',
        deadline: '2025-06-30',
        caption: 'Tabungan untuk liburan keluarga ke Bali',
        adminPaymentMethod: {
            type: 'ewallet',
            provider: 'GoPay',
            accountNumber: '081234567890',
            accountName: 'Budi Santoso (Admin)',
        },
    },
    {
        id: 'g2',
        name: 'Dana Darurat Keluarga',
        thumbnail: 'https://picsum.photos/200/200?random=20',
        currentAmount: 10000000,
        targetAmount: 10000000,
        memberCount: 2,
        isAdmin: true,
        createdAt: '2024-02-01',
        members: groupMembers2,
        media: [],
        status: 'active',
        distributionType: 'by_contribution',
        deadline: '2025-12-31',
        adminPaymentMethod: {
            type: 'bank',
            provider: 'BCA',
            accountNumber: '1234567890',
            accountName: 'Budi Santoso (Admin)',
        },
    },
    {
        id: 'g3',
        name: 'Beli Laptop Bersama',
        thumbnail: 'https://picsum.photos/200/200?random=30',
        currentAmount: 3200000,
        targetAmount: 20000000,
        memberCount: 3,
        isAdmin: false,
        createdAt: '2024-03-10',
        members: groupMembers1.slice(0, 3),
        media: groupMedia.slice(0, 1),
        status: 'active',
        distributionType: 'equal',
        adminPaymentMethod: {
            type: 'ewallet',
            provider: 'Dana',
            accountNumber: '081987654321',
            accountName: 'Admin Laptop Group',
        },
    },
];

// Mock transactions with verified status
export const mockTransactions: Transaction[] = [
    {
        id: 't1',
        type: 'contribution',
        amount: 500000,
        groupId: 'g1',
        groupName: 'Liburan Bali 2025',
        userId: '2',
        userName: 'Siti Rahayu',
        userAvatar: mockFriends[0].avatar,
        timestamp: '2024-12-29T10:30:00',
        status: 'verified',
    },
    {
        id: 't2',
        type: 'contribution',
        amount: 1000000,
        groupId: 'g2',
        groupName: 'Dana Darurat Keluarga',
        userId: '1',
        userName: currentUser.name,
        userAvatar: currentUser.avatar,
        timestamp: '2024-12-28T14:20:00',
        status: 'verified',
    },
    {
        id: 't3',
        type: 'contribution',
        amount: 750000,
        groupId: 'g1',
        groupName: 'Liburan Bali 2025',
        userId: '3',
        userName: 'Ahmad Yani',
        userAvatar: mockFriends[1].avatar,
        timestamp: '2024-12-27T09:15:00',
        status: 'verified',
    },
    // Example pending transaction
    {
        id: 't4',
        type: 'contribution',
        amount: 250000,
        groupId: 'g1',
        groupName: 'Liburan Bali 2025',
        userId: '4',
        userName: 'Dewi Lestari',
        userAvatar: mockFriends[2].avatar,
        timestamp: '2024-12-29T15:00:00',
        status: 'pending',
        proofImage: 'https://picsum.photos/300/400?random=100',
    },
];

// Mock friend requests
export const mockFriendRequests: FriendRequest[] = [
    {
        id: 'fr1',
        from: {
            id: '6',
            name: 'Maya Indah',
            age: 26,
            gender: 'Perempuan',
            avatar: 'https://i.pravatar.cc/150?img=20',
        },
        timestamp: '2024-12-28T16:00:00',
        status: 'pending',
    },
    {
        id: 'fr2',
        from: {
            id: '7',
            name: 'Agus Salim',
            age: 29,
            gender: 'Laki-laki',
            avatar: 'https://i.pravatar.cc/150?img=25',
        },
        timestamp: '2024-12-27T11:30:00',
        status: 'pending',
    },
];

// Mock achievements (icons are Ionicons names, not emojis)
export const mockAchievements: Achievement[] = [
    { id: 'a1', title: 'Penabung Pertama', icon: 'trophy', unlockedAt: '2024-01-15' },
    { id: 'a2', title: 'Konsisten 7 Hari', icon: 'flame', unlockedAt: '2024-01-22' },
    { id: 'a3', title: 'Target Tercapai', icon: 'flag', unlockedAt: '2024-03-01' },
];

// Analytics data for charts
export const mockAnalyticsData = [
    { month: 'Jan', contribution: 2500000, withdrawal: 0 },
    { month: 'Feb', contribution: 3200000, withdrawal: 0 },
    { month: 'Mar', contribution: 2800000, withdrawal: 1000000 },
    { month: 'Apr', contribution: 4100000, withdrawal: 0 },
    { month: 'Mei', contribution: 3600000, withdrawal: 500000 },
    { month: 'Jun', contribution: 4500000, withdrawal: 0 },
];
