export interface User {
    id: string;
    name: string;
    age: number;
    gender: 'Laki-laki' | 'Perempuan' | 'Lainnya';
    avatar: string;
    avatar_url?: string;
    username?: string;
    email?: string;
    isOnline?: boolean;
    paymentMethod?: PaymentMethod;
}

export interface PaymentMethod {
    type: 'bank' | 'ewallet';
    provider: string;
    accountNumber: string;
    accountName: string;
}

export interface Group {
    id: string;
    name: string;
    title?: string; // Alias for name
    thumbnail: string;
    currentAmount: number;
    current_amount?: number; // Alias for Supabase
    targetAmount: number;
    target_amount?: number; // Alias for Supabase
    memberCount: number;
    member_count?: number; // Alias for Supabase
    isAdmin: boolean;
    createdAt: string;
    created_at?: string; // Alias for Supabase
    members: GroupMember[];
    media: GroupMedia[];
    status: 'active' | 'completed';
    adminPaymentMethod?: PaymentMethod;
    admin_id?: string;
    // Extended fields for create/edit group
    deadline?: string;
    distributionType: 'equal' | 'by_contribution';
    distribution_type?: 'Equal' | 'Contribution'; // Supabase casing
    caption?: string;
    saving_destination?: string;
    saving_destination_provider?: string;
    group_members?: any[];
}

export interface GroupMember {
    user: User;
    contributionAmount: number;
    joinedAt: string;
    // Distribution flow statuses
    distributionStatus?: 'pending' | 'sent' | 'approved' | 'disputed';
    distributionProof?: string;
    distributionAmount?: number;
    disputeReason?: string;
}

export interface GroupMedia {
    id: string;
    type: 'photo' | 'video';
    url: string;
    thumbnail?: string;
}

export interface Transaction {
    id: string;
    type: 'contribution' | 'withdrawal';
    amount: number;
    groupId: string;
    groupName: string;
    userId: string;
    userName: string;
    userAvatar: string;
    timestamp: string;
    status: 'pending' | 'verified' | 'rejected';
    proofImage?: string;
    // Extended fields for verification
    paymentMethod?: string;
    rejectionNote?: string;
}

export interface FriendRequest {
    id: string;
    from: User;
    timestamp: string;
    status: 'pending' | 'accepted' | 'rejected';
}

export interface Achievement {
    id: string;
    title: string;
    icon: string;
    unlockedAt: string;
}
