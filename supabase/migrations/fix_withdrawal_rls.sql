-- =================================================================
-- Fix Withdrawal RLS Policy
-- =================================================================
-- Allow recipients of a withdrawal to update the status to 'completed'
-- This enables members to confirm receipt of their funds.
-- =================================================================

-- Drop the overly restrictive policy that only allowing admins to update
DROP POLICY IF EXISTS "Group admins can update withdrawals" ON public.withdrawals;

-- Policy: Group admins can update any withdrawal in their group
CREATE POLICY "Group admins can update withdrawals"
ON public.withdrawals FOR UPDATE
USING (
    auth.uid() = admin_id 
    OR EXISTS (
        SELECT 1 FROM public.groups
        WHERE groups.id = withdrawals.group_id
        AND groups.admin_id = auth.uid()
    )
);

-- Policy: Recipients can update their own withdrawal status to 'completed'
CREATE POLICY "Recipients can confirm withdrawal receipt"
ON public.withdrawals FOR UPDATE
USING (auth.uid() = recipient_id)
WITH CHECK (
    auth.uid() = recipient_id 
    AND status = 'completed'
);
