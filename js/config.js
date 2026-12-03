/**
 * StudentFlow Supabase Configuration
 * ---------------------------------------------------------------------------
 * Replace these two values with your Supabase project's URL and Publishable
 * (or legacy Anon) key from:
 *   Supabase Dashboard -> Project Settings -> API
 *
 * SECURITY NOTE:
 * Never place your `service_role` or `secret` key in frontend code.
 * Only the public URL and publishable/anon key belong here.
 */
export const SUPABASE_CONFIG = {
  url: window.__STUDENTFLOW_ENV__?.SUPABASE_URL || 'https://qdiwshqxbcfywaucogxf.supabase.co',
  publishableKey:
    window.__STUDENTFLOW_ENV__?.SUPABASE_PUBLISHABLE_KEY ||
    'sb_publishable_NDsbMPK-qQWfusJxa1kyUA_lw_uxm21',
};

export function isSupabaseConfigured() {
  return (
    Boolean(SUPABASE_CONFIG.url) &&
    Boolean(SUPABASE_CONFIG.publishableKey) &&
    !SUPABASE_CONFIG.url.includes('YOUR_PROJECT_REF') &&
    !SUPABASE_CONFIG.publishableKey.includes('YOUR_SUPABASE_PUBLISHABLE_KEY')
  );
}
