-- Add username and email columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS username TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS email TEXT;

-- Create index for faster username search
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- Update handle_new_user function to populate username and email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, date_of_birth, gender, email, username)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
        COALESCE((NEW.raw_user_meta_data->>'date_of_birth')::date, CURRENT_DATE),
        NEW.raw_user_meta_data->>'gender',
        NEW.email, -- Get email directly from auth.users
        NEW.raw_user_meta_data->>'username' -- Get username from metadata
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Optional: Backfill email for existing profiles (requires access to auth.users which needs privileges)
-- We can't easily backfill email here without superuser, but for new users it will work.
-- Existing users will have null email/username until updated.
