import { createClient } from '@supabase/supabase-js';

// NOTE: For now we read Supabase config directly as constants so that
// it works reliably in Expo without fighting env/manifest differences.
// These values already exist in your app config; duplicating them here
// is acceptable for this personal project. For production, move back
// to env-driven config.
import Constants from "expo-constants";

const extra = Constants.expoConfig?.extra;
const supabaseUrl = extra?.VITE_SUPABASE_URL;
const supabaseKey = extra?.VITE_SUPABASE_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);