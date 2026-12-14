import { Queryable } from "./db";
import { ScoringConfig } from "./settings";

/**
 * Idempotent points reconciliation for one partner.
 *
 * Rules
 *  - Only VERIFIED, non-deleted registrations score (cfg.registration points each, once, enforced by a unique index).
 *  - A registration that is later rejected / deleted has its points voided (history is kept, never deleted).
 *  - Milestone bonuses are awarded once per milestone while the verified count is at/above the threshold.
 *    If the count later drops below the threshold the bonus is voided, and it can only be re-awarded when the
 *    threshold is crossed again — so the same milestone is never counted twice.
 *  - Points are attributed to the moment the registration was verified (earned_at).
 */
export async function syncPartner(q: Queryable, partnerId: number, cfg: ScoringConfig, actor = "system") {
  const verified = await q.query<{ id: number; verified_at: Date }>(
    `select id, coalesce(verified_at, registered_at) as verified_at
       from registrations
      where partner_id = $1 and status = 'verified' and deleted_at is null
      order by coalesce(verified_at, registered_at), id`,
    [partnerId]
  );
  const verifiedIds = new Set(verified.map((v) => v.id));

  const active = await q.query<{ id: number; kind: string; registration_id: number | null; milestone_key: string | null }>(
    `select id, kind, registration_id, milestone_key from points_ledger
      where partner_id = $1 and voided_at is null and kind in ('registration','milestone')`,
    [partnerId]
  );

  // 1) Registration points
  const scored = new Set(active.filter((a) => a.kind === "registration").map((a) => a.registration_id));
  for (const v of verified) {
    if (!scored.has(v.id)) {
      await q.query(
        `insert into points_ledger (partner_id, points, kind, reason, registration_id, earned_at, created_by)
         values ($1,$2,'registration','Verified registration',$3,$4,$5) on conflict do nothing`,
        [partnerId, cfg.registration, v.id, v.verified_at, actor]
      );
    }
  }
  for (const a of active.filter((a) => a.kind === "registration")) {
    if (a.registration_id == null || !verifiedIds.has(a.registration_id)) {
      await q.query(
        `update points_ledger set voided_at = now(), void_reason = 'Registration no longer verified' where id = $1`,
        [a.id]
      );
    }
  }

  // 2) Milestone bonuses
  const count = verified.length;
  const activeMilestones = new Map(active.filter((a) => a.kind === "milestone").map((a) => [a.milestone_key, a.id]));
  for (const m of cfg.milestones) {
    const key = `m${m.count}`;
    const has = activeMilestones.has(key);
    if (count >= m.count && !has) {
      const crossing = verified[m.count - 1];
      await q.query(
        `insert into points_ledger (partner_id, points, kind, reason, milestone_key, earned_at, created_by)
         values ($1,$2,'milestone',$3,$4,$5,$6) on conflict do nothing`,
        [partnerId, m.bonus, `${m.count}-registration milestone bonus`, key, crossing.verified_at, actor]
      );
    } else if (count < m.count && has) {
      await q.query(
        `update points_ledger set voided_at = now(), void_reason = 'Verified registrations fell below milestone' where id = $1`,
        [activeMilestones.get(key)]
      );
    }
  }
}

export async function syncAllPartners(q: Queryable, cfg: ScoringConfig, actor = "system") {
  const ps = await q.query<{ id: number }>("select id from partners");
  for (const p of ps) await syncPartner(q, p.id, cfg, actor);
}
