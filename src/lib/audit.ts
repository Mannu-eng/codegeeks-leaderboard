import { Queryable, query } from "./db";

export async function audit(
  q: Queryable | null,
  actor: string,
  action: string,
  entity?: string,
  entityId?: string | number,
  details?: Record<string, unknown>
) {
  const sql = `insert into audit_log (actor, action, entity, entity_id, details) values ($1,$2,$3,$4,$5::jsonb)`;
  const params = [actor, action, entity ?? null, entityId != null ? String(entityId) : null, details ? JSON.stringify(details) : null];
  if (q) await q.query(sql, params);
  else await query(sql, params);
}
