-- =================================================================
-- Transfer Proofs Storage Policy
-- =================================================================
-- Allow group members to view transfer proofs for contributions in their groups
-- This keeps the bucket private while enabling the verification history feature
-- =================================================================

-- Drop existing policy if it conflicts (optional, comment out if not needed)
-- DROP POLICY IF EXISTS "Users can view own transfer proofs" ON storage.objects;

-- Policy: Group members can view transfer proofs for their group's contributions
CREATE POLICY "Group members can view contribution proofs"
ON storage.objects FOR SELECT
USING (
    bucket_id = 'transfer_proofs' 
    AND EXISTS (
        SELECT 1 FROM public.contributions c
        JOIN public.group_members gm ON c.group_id = gm.group_id
        WHERE c.proof_url LIKE '%' || storage.objects.name
        AND gm.user_id = auth.uid()
    )
);

-- Note: INSERT policy should already exist ("Users can upload own transfer proofs")
-- Note: Status changes are controlled by contributions table RLS, not storage
