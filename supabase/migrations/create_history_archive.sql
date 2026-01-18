-- Migration: Create contribution_history table and archive function
-- This preserves contribution records when groups are deleted

-- Create contribution_history table (same structure as contributions but with archived_at)
CREATE TABLE IF NOT EXISTS contribution_history (
    id UUID PRIMARY KEY,
    group_id UUID, -- Not a foreign key since group may be deleted
    group_title TEXT, -- Store the title for display
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    amount DECIMAL(15, 2) NOT NULL,
    status TEXT NOT NULL,
    transfer_proof_url TEXT,
    verified_at TIMESTAMPTZ,
    verified_by UUID,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL,
    archived_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create withdrawal_history table (same structure as withdrawals but with archived_at)
CREATE TABLE IF NOT EXISTS withdrawal_history (
    id UUID PRIMARY KEY,
    group_id UUID,
    group_title TEXT,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    amount DECIMAL(15, 2) NOT NULL,
    status TEXT NOT NULL,
    receipt_url TEXT,
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    archived_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for contribution_history
ALTER TABLE contribution_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own contribution history"
    ON contribution_history FOR SELECT
    USING (user_id = auth.uid());

-- RLS Policies for withdrawal_history
ALTER TABLE withdrawal_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own withdrawal history"
    ON withdrawal_history FOR SELECT
    USING (user_id = auth.uid());

-- Function to archive group data before deletion
CREATE OR REPLACE FUNCTION archive_group_data(p_group_id UUID)
RETURNS VOID AS $$
DECLARE
    v_group_title TEXT;
BEGIN
    -- Get group title
    SELECT title INTO v_group_title FROM groups WHERE id = p_group_id;
    
    -- Archive contributions
    INSERT INTO contribution_history (id, group_id, group_title, user_id, amount, status, transfer_proof_url, verified_at, verified_by, notes, created_at)
    SELECT id, group_id, v_group_title, user_id, amount, status, transfer_proof_url, verified_at, verified_by, notes, created_at
    FROM contributions
    WHERE group_id = p_group_id;
    
    -- Archive withdrawals
    INSERT INTO withdrawal_history (id, group_id, group_title, user_id, amount, status, receipt_url, confirmed_at, created_at)
    SELECT id, group_id, v_group_title, user_id, amount, status, receipt_url, confirmed_at, created_at
    FROM withdrawals
    WHERE group_id = p_group_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION archive_group_data(UUID) TO authenticated;
