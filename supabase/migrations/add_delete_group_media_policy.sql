-- =================================================================
-- Add DELETE policy for group_media table
-- =================================================================
-- Purpose: Allow users to delete their own uploaded media, 
--          and group admins to delete any media in their groups
-- =================================================================

-- Policy for deleting group media
CREATE POLICY "Group members can delete own media"
    ON public.group_media FOR DELETE
    USING (
        -- User can delete their own media
        auth.uid() = uploaded_by
        OR 
        -- Or admin can delete any media in their group
        EXISTS (
            SELECT 1 FROM public.groups
            WHERE groups.id = group_media.group_id
            AND groups.admin_id = auth.uid()
        )
    );
