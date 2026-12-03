#!/usr/bin/env node
/**
 * Applies supabase/migrations/*.sql (once each, in order) and optionally the
 * placeholder seed, using SUPABASE_DB_URL from .env.local.
 *
 *   npm run db:setup            → migrations only
 *   npm run db:setup -- --seed  → migrations + placeholder products/categories/blog post
 *
 * SUPABASE_DB_URL: Supabase dashboard → Connect → "Session pooler" URI,
 * with your database password filled in. Only needed on your computer;
 * do not add it to Vercel.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const url = process.env.SUPABASE_DB_URL;
if (!url || url.includes('YOUR-PASSWORD') || url.includes('[YOUR')) {
  console.error('Set SUPABASE_DB_URL in .env.local (Supabase → Connect → Session pooler URI, with your password).');
  process.exit(1);
}

const caPath = process.env.SUPABASE_DB_CA;
const ssl = caPath && existsSync(caPath) ? { ca: readFileSync(caPath, 'utf8') } : { rejectUnauthorized: false };
if (!caPath) console.warn('Note: connecting with TLS but without certificate pinning. Set SUPABASE_DB_CA to the CA file from Supabase → Database settings to pin it.');

const client = new pg.Client({ connectionString: url, ssl });
try {
  await client.connect();
} catch (e) {
  console.error('Could not connect to the database:', e.message);
  console.error('Check the password in SUPABASE_DB_URL, and use the Session pooler URI if your network has no IPv6.');
  process.exit(1);
}

try {
  await client.query(`create schema if not exists raagi_meta;
    create table if not exists raagi_meta.migrations (name text primary key, applied_at timestamptz not null default now());`);
  const done = new Set((await client.query('select name from raagi_meta.migrations')).rows.map((r) => r.name));

  const dir = join(root, 'supabase', 'migrations');
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  for (const f of files) {
    if (done.has(f)) {
      console.log(`✓ ${f} (already applied)`);
      continue;
    }
    await client.query('begin');
    try {
      await client.query(readFileSync(join(dir, f), 'utf8'));
      await client.query('insert into raagi_meta.migrations (name) values ($1)', [f]);
      await client.query('commit');
      console.log(`✓ ${f} applied`);
    } catch (e) {
      await client.query('rollback');
      throw new Error(`${f} failed: ${e.message}`);
    }
  }

  if (process.argv.includes('--seed')) {
    const { rows } = await client.query('select count(*)::int as n from public.categories');
    if (rows[0].n > 0) {
      console.log('• Seed skipped: categories already exist (the placeholder data only loads into an empty store).');
    } else {
      await client.query('begin');
      await client.query(readFileSync(join(root, 'supabase', 'seed.sql'), 'utf8'));
      await client.query('commit');
      console.log('✓ Placeholder catalogue, categories, shipping rates and blog post added');
    }
  }
  console.log('\nDatabase ready.');
} catch (e) {
  console.error('\nSetup stopped:', e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
