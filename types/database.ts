// Database types generated from Supabase schema
export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface Database {
    public: {
        Tables: {
            profiles: {
                Row: {
                    id: string
                    full_name: string
                    username: string | null
                    email: string | null
                    date_of_birth: string
                    gender: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id: string
                    full_name: string
                    username?: string | null
                    email?: string | null
                    date_of_birth: string
                    gender?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    full_name?: string
                    username?: string | null
                    email?: string | null
                    date_of_birth?: string
                    gender?: string | null
                    created_at?: string
                    updated_at?: string
                }
            }
            payment_methods: {
                Row: {
                    id: string
                    user_id: string
                    provider: string
                    account_number: string
                    account_name: string | null
                    type: string | null
                    is_active: boolean
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    provider: string
                    account_number: string
                    account_name?: string | null
                    type?: string | null
                    is_active?: boolean
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    provider?: string
                    account_number?: string
                    account_name?: string | null
                    type?: string | null
                    is_active?: boolean
                    created_at?: string
                    updated_at?: string
                }
            }
            groups: {
                Row: {
                    id: string
                    admin_id: string
                    title: string
                    caption: string | null
                    target_amount: number
                    current_amount: number
                    distribution_type: string
                    saving_destination: string | null
                    deadline: string
                    allow_share: boolean
                    status: string
                    created_at: string
                    updated_at: string
                    completed_at: string | null
                }
                Insert: {
                    id?: string
                    admin_id: string
                    title: string
                    caption?: string | null
                    target_amount: number
                    current_amount?: number
                    distribution_type: string
                    saving_destination?: string | null
                    deadline: string
                    allow_share?: boolean
                    status?: string
                    created_at?: string
                    updated_at?: string
                    completed_at?: string | null
                }
                Update: {
                    id?: string
                    admin_id?: string
                    title?: string
                    caption?: string | null
                    target_amount?: number
                    current_amount?: number
                    distribution_type?: string
                    saving_destination?: string | null
                    deadline?: string
                    allow_share?: boolean
                    status?: string
                    created_at?: string
                    updated_at?: string
                    completed_at?: string | null
                }
            }
            group_members: {
                Row: {
                    id: string
                    group_id: string
                    user_id: string
                    role: string
                    joined_at: string
                }
                Insert: {
                    id?: string
                    group_id: string
                    user_id: string
                    role: string
                    joined_at?: string
                }
                Update: {
                    id?: string
                    group_id?: string
                    user_id?: string
                    role?: string
                    joined_at?: string
                }
            }
            contributions: {
                Row: {
                    id: string
                    group_id: string
                    user_id: string
                    amount: number
                    proof_url: string | null
                    payment_method_id: string | null
                    status: string
                    notes: string | null
                    created_at: string
                    updated_at: string
                    approved_at: string | null
                    approved_by: string | null
                }
                Insert: {
                    id?: string
                    group_id: string
                    user_id: string
                    amount: number
                    proof_url?: string | null
                    payment_method_id?: string | null
                    status?: string
                    notes?: string | null
                    created_at?: string
                    updated_at?: string
                    approved_at?: string | null
                    approved_by?: string | null
                }
                Update: {
                    id?: string
                    group_id?: string
                    user_id?: string
                    amount?: number
                    proof_url?: string | null
                    payment_method_id?: string | null
                    status?: string
                    notes?: string | null
                    created_at?: string
                    updated_at?: string
                    approved_at?: string | null
                    approved_by?: string | null
                }
            }
            withdrawals: {
                Row: {
                    id: string
                    group_id: string
                    admin_id: string
                    amount: number
                    recipient_id: string | null
                    payment_method_id: string | null
                    proof_url: string | null
                    status: string
                    notes: string | null
                    created_at: string
                    updated_at: string
                    completed_at: string | null
                }
                Insert: {
                    id?: string
                    group_id: string
                    admin_id: string
                    amount: number
                    recipient_id?: string | null
                    payment_method_id?: string | null
                    proof_url?: string | null
                    status?: string
                    notes?: string | null
                    created_at?: string
                    updated_at?: string
                    completed_at?: string | null
                }
                Update: {
                    id?: string
                    group_id?: string
                    admin_id?: string
                    amount?: number
                    recipient_id?: string | null
                    payment_method_id?: string | null
                    proof_url?: string | null
                    status?: string
                    notes?: string | null
                    created?: string
                    updated_at?: string
                    completed_at?: string | null
                }
            }
            notifications: {
                Row: {
                    id: string
                    user_id: string
                    type: string
                    title: string
                    message: string
                    payload: Json | null
                    is_read: boolean
                    created_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    type: string
                    title: string
                    message: string
                    payload?: Json | null
                    is_read?: boolean
                    created_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    type?: string
                    title?: string
                    message?: string
                    payload?: Json | null
                    is_read?: boolean
                    created_at?: string
                }
            }
            friendships: {
                Row: {
                    id: string
                    requester_id: string
                    receiver_id: string
                    status: string
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    requester_id: string
                    receiver_id: string
                    status?: string
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    requester_id?: string
                    receiver_id?: string
                    status?: string
                    created_at?: string
                    updated_at?: string
                }
            }
            group_media: {
                Row: {
                    id: string
                    group_id: string
                    uploaded_by: string
                    media_url: string
                    media_type: string | null
                    caption: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    group_id: string
                    uploaded_by: string
                    media_url: string
                    media_type?: string | null
                    caption?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    group_id?: string
                    uploaded_by?: string
                    media_url?: string
                    media_type?: string | null
                    caption?: string | null
                    created_at?: string
                }
            }
        }
        Views: {}
        Functions: {}
        Enums: {}
    }
}
