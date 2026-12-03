import 'server-only';
import { cache } from 'react';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { CONTENT_DEFAULTS, type ContentKey } from '@/lib/content-defaults';

export type SiteContent = Record<ContentKey, string>;

/** All site copy: defaults overlaid with whatever the owner has edited. Cached per request. */
export const getContent = cache(async (): Promise<SiteContent> => {
  const content: SiteContent = { ...CONTENT_DEFAULTS };
  try {
    const { data } = await createSupabaseAdmin().from('site_content').select('key, value');
    for (const row of data ?? []) {
      if (row.key in content) content[row.key as ContentKey] = row.value;
    }
  } catch {
    // Database not configured yet — fall back to defaults.
  }
  return content;
});
