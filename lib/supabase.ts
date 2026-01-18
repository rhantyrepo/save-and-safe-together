import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vfsximburpdeyrimapbq.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmc3hpbWJ1cnBkZXlyaW1hcGJxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMTg5NTgsImV4cCI6MjA4MjU5NDk1OH0.X3tA0s05RdrFp84I0mWdqdmYZl8yH4GEJiv7VLVkc7I';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});
