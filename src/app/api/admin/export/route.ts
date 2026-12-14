import { NextRequest } from "next/server";
import { admin } from "@/lib/api";
import { query } from "@/lib/db";
import { loadData, overall } from "@/lib/leaderboard";
import { audit } from "@/lib/audit";
export const dynamic = "force-dynamic";

function esc(v: unknown): string {
  if (v == null) return "";
  let s = v instanceof Date ? v.toISOString() : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function csv(headers: string[], rows: unknown[][]) {
  return "﻿" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
}

export const GET = admin(async (req: NextRequest, s) => {
  const type = new URL(req.url).searchParams.get("type") ?? "leaderboard";
  let name = type, content = "";
  if (type === "leaderboard") {
    const d = await loadData();
    content = csv(["Position", "Community Partner", "Verified Registrations", "Points", "This Week Registrations", "Last Week Registrations", "Weekly Growth %", "Status"],
      overall(d).map((r) => [r.position, r.partner.name, r.registrations, r.points, r.weekRegs, r.prevWeekRegs, r.weekGrowthPct ?? "", r.onTrack ? "On track" : "Pit stop"]));
  } else if (type === "registrations") {
    const rows = await query(`select r.id, p.name as partner, r.participant_name, r.participant_email, r.participant_phone, r.status, r.registered_at, r.verified_at, r.verified_by, r.notes, r.deleted_at, r.delete_reason
      from registrations r join partners p on p.id = r.partner_id order by r.registered_at desc`);
    content = csv(["ID", "Partner", "Participant", "Email", "Phone", "Status", "Registered at", "Verified at", "Verified by", "Notes", "Deleted at", "Delete reason"],
      rows.map((r: any) => [r.id, r.partner, r.participant_name, r.participant_email, r.participant_phone, r.status, r.registered_at, r.verified_at, r.verified_by, r.notes, r.deleted_at, r.delete_reason]));
  } else if (type === "points") {
    const rows = await query(`select l.id, p.name as partner, l.kind, l.points, l.reason, l.earned_at, l.created_by, l.voided_at, l.void_reason
      from points_ledger l join partners p on p.id = l.partner_id order by l.earned_at desc, l.id desc`);
    content = csv(["ID", "Partner", "Type", "Points", "Reason", "Earned at", "Created by", "Voided at", "Void reason"],
      rows.map((r: any) => [r.id, r.partner, r.kind, r.points, r.reason, r.earned_at, r.created_by, r.voided_at, r.void_reason]));
  } else if (type === "audit") {
    const rows = await query(`select id, created_at, actor, action, entity, entity_id, details from audit_log order by id desc limit 5000`);
    content = csv(["ID", "When", "Actor", "Action", "Entity", "Entity ID", "Details"], rows.map((r: any) => [r.id, r.created_at, r.actor, r.action, r.entity, r.entity_id, r.details]));
  } else return new Response("Unknown export type", { status: 400 });
  await audit(null, s.email, "export", "export", type);
  return new Response(content, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="codegeeks-${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
