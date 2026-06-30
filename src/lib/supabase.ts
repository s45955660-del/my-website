import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(url?.trim() && anonKey?.trim());
}

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error('[宠物伴读] 未配置 Supabase，请检查 .env 中的 VITE_SUPABASE_URL 与 VITE_SUPABASE_ANON_KEY');
  }
  if (!client) {
    client = createClient(url!, anonKey!);
  }
  return client;
}
