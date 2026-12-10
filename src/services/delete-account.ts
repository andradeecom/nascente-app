import { supabase } from '@/lib/supabase';

export async function callDeleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account', { body: {} });

  if (error) {
    const raw = (error as unknown as { context?: { json?: () => Promise<{ message?: string }> } }).context;
    if (raw?.json) {
      try {
        const body = await raw.json();
        if (body?.message) throw new Error(body.message);
      } catch (inner) {
        if (inner instanceof Error && inner.message) throw inner;
      }
    }
    throw new Error(error.message);
  }
}
