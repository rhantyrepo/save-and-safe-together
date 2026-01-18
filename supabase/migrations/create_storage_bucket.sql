-- Create the storage bucket 'group_media' (using underscore)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('group_media', 'group_media', true)
ON CONFLICT (id) DO NOTHING;

-- Policy to allow public access for reading images
-- DROP POLICY IF EXISTS "Public Access" ON storage.objects; 
CREATE POLICY "Public Read group_media"
ON storage.objects FOR SELECT
USING ( bucket_id = 'group_media' );

-- Policy to allow authenticated uploads to group_media
CREATE POLICY "Authenticated Insert group_media"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'group_media' AND auth.role() = 'authenticated' );

-- Policy to allow users to delete their own objects
CREATE POLICY "Owner Delete group_media"
ON storage.objects FOR DELETE
USING ( bucket_id = 'group_media' AND auth.uid() = owner );
