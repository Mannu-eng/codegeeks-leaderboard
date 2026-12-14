import { z } from "zod";
import { admin, body, json } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { audit } from "@/lib/audit";
import { UserError } from "@/lib/services";
export const dynamic = "force-dynamic";
export const POST = admin(async (req, s) => {
  const v = await body(req, z.object({ current: z.string().min(1), next: z.string().min(10, "Use at least 10 characters").max(200) }));
  const row = await one<{ password_hash: string }>("select password_hash from admin_users where id=$1", [s.uid]);
  if (!row || !verifyPassword(v.current, row.password_hash)) throw new UserError("Current password is incorrect", 403);
  await query("update admin_users set password_hash=$2 where id=$1", [s.uid, hashPassword(v.next)]);
  await audit(null, s.email, "admin.password_change", "admin", s.uid);
  return json({ ok: true });
});
