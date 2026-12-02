import { sql } from 'drizzle-orm';
import { db } from '@/db';
import type { ActivationEvent, ActivationReport } from './types';

/** Product actions must still succeed when optional measurement is unavailable. */
export async function recordActivation(userId: number, event: ActivationEvent): Promise<void> {
  try {
    await db.execute(sql`INSERT INTO creator_activation_events (user_id,event) VALUES (${userId},${event}) ON CONFLICT (user_id,event) DO NOTHING`);
  } catch (error) {
    console.warn('[activation] milestone unavailable', error instanceof Error ? error.name : 'UnknownError');
  }
}

/** Cohort starts at rollout or the selected UTC window, whichever is later. No historical guesses. */
export async function activationReport(days: number): Promise<ActivationReport> {
  const [config] = await db.execute<{ [key: string]: unknown; started_at: string }>(sql`SELECT started_at FROM creator_activation_config WHERE id=1`);
  if (!config) throw new Error('Activation migration is not installed');
  const measuredAt = new Date();
  const windowStart = new Date(measuredAt);
  windowStart.setUTCHours(0,0,0,0);
  windowStart.setUTCDate(windowStart.getUTCDate()-days+1);
  const trackingSince = new Date(config.started_at).toISOString();
  const cohortSince = new Date(Math.max(windowStart.getTime(),Date.parse(trackingSince))).toISOString();
  const [row] = await db.execute<Record<string, unknown>>(sql`
    WITH milestones AS (
      SELECT u.user_id, u.created_at,
        min(e.occurred_at) FILTER (WHERE e.event='account_verified') AS verified,
        min(e.occurred_at) FILTER (WHERE e.event='setup_completed') AS setup,
        min(e.occurred_at) FILTER (WHERE e.event='store_created') AS store,
        min(e.occurred_at) FILTER (WHERE e.event='store_published') AS published,
        min(e.occurred_at) FILTER (WHERE e.event='store_link_copied') AS shared,
        min(e.occurred_at) FILTER (WHERE e.event='instagram_connected') AS instagram,
        min(e.occurred_at) FILTER (WHERE e.event='automation_enabled') AS automation
      FROM users u LEFT JOIN creator_activation_events e ON e.user_id=u.user_id
      WHERE u.created_at>=${cohortSince}::timestamptz AND u.created_at<=${measuredAt.toISOString()}::timestamptz
      GROUP BY u.user_id
    ), steps AS (
      SELECT *, verified>=created_at AS verified_ok,
        verified>=created_at AND setup>=verified AS setup_ok,
        verified>=created_at AND setup>=verified AND store>=setup AS store_ok,
        verified>=created_at AND setup>=verified AND store>=setup AND published>=store AS published_ok,
        verified>=created_at AND setup>=verified AND instagram>=setup AS instagram_ok
      FROM milestones
    ) SELECT count(*) AS accounts,
      count(*) FILTER (WHERE verified_ok) AS account_verified,
      count(*) FILTER (WHERE setup_ok) AS setup_completed,
      count(*) FILTER (WHERE store_ok) AS store_created,
      count(*) FILTER (WHERE published_ok) AS store_published,
      count(*) FILTER (WHERE published_ok AND shared>=published) AS store_link_copied,
      count(*) FILTER (WHERE instagram_ok) AS instagram_connected,
      count(*) FILTER (WHERE instagram_ok AND automation>=instagram) AS automation_enabled
    FROM steps
  `);
  const counts = Object.fromEntries(Object.entries(row).map(([key,value])=>[key,Number(value)])) as ActivationReport['counts'];
  return {days,trackingSince,cohortSince,measuredAt:measuredAt.toISOString(),counts};
}
