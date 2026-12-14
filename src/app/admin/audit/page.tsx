import { query } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { fmtDateTimeLong } from "@/lib/time";
import { AdminHeader } from "@/components/admin/AdminHeader";
export default async function Page() {
  const tz = (await getSettings()).general.timezone;
  const rows = await query<any>("select * from audit_log order by id desc limit 300");
  return (
    <>
      <AdminHeader title="Audit log" subtitle="Every important admin action, newest first (latest 300)."><a className="btn btn-sm" href="/api/admin/export?type=audit">↓ Export CSV</a></AdminHeader>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px]"><thead className="border-b border-edge bg-asphalt/60"><tr><th className="th">When</th><th className="th">Actor</th><th className="th">Action</th><th className="th">Details</th></tr></thead>
          <tbody>{rows.map((r: any) => (
            <tr key={r.id} className="border-b border-edge/60 align-top last:border-0">
              <td className="td num whitespace-nowrap text-xs text-zinc-500">{fmtDateTimeLong(r.created_at, tz)}</td><td className="td text-sm text-zinc-300">{r.actor}</td>
              <td className="td"><span className="chip">{r.action}</span>{r.entity && <span className="ml-2 text-xs text-zinc-600">{r.entity}{r.entity_id ? ` #${r.entity_id}` : ""}</span>}</td>
              <td className="td max-w-md break-words font-mono text-[11px] text-zinc-500">{r.details ? JSON.stringify(r.details) : ""}</td>
            </tr>))}
            {!rows.length && <tr><td colSpan={4} className="px-4 py-12 text-center text-sm text-zinc-500">No activity yet.</td></tr>}</tbody></table>
      </div>
    </>
  );
}
