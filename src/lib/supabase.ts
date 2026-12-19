import { createClient } from '@supabase/supabase-js';

// Browser client: only used for reviewer login. All data goes through the Hono API.
const url = import.meta.env.VITE_SUPABASE_URL || import.meta.env.SUPABASE_URL || 'https://ebugjrslrhbxvzhhfskk.supabase.co';
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_Rpjonod57HPlmyYmcrHxZg__khTq5xf';

export const supabase = createClient(url, key);
