-- =================================================================
-- Add DELETE policy for Groups table
-- =================================================================
-- Allows group admins to delete their own groups.
-- Cascade deletes for members, contributions, etc. are handled by 
-- foreign key constraints defined in initial_schema.sql.

CREATE POLICY "Admins can delete their groups"
    ON public.groups FOR DELETE
    USING (auth.uid() = admin_id);
