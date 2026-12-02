/**
 * Evening digest email template. Edit this file to change the wording/layout.
 * Everything here is plain functions, so no other code needs to change.
 */
export type DigestParcel = {
  refCode: string;
  itemName: string;
  quantity: number;
  sender: string;
  recipient: string;
  project: string;
  courier: string;
  trackingNumber: string;
  notes: string;
  receivedAt: Date;
  loggedBy: string;
  cid: string | null; // inline photo reference, if the photo could be read
};

export type DigestContext = {
  date: Date;
  today: DigestParcel[]; // arrived today, still not collected by PMC
  earlier: DigestParcel[]; // arrived on earlier days, still not collected
};

const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fmtTime = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const fmtDay = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function digestSubject(c: DigestContext): string {
  const n = c.today.length + c.earlier.length;
  return `Parcel Desk: ${n} parcel${n === 1 ? "" : "s"} waiting for pickup (${fmtDate(c.date)})`;
}

function rows(list: DigestParcel[], showDay: boolean): string {
  return list
    .map((p) => {
      const meta = [
        `From: ${esc(p.sender)}`,
        `For: <b>${esc(p.recipient)}</b>`,
        p.project && `Project: ${esc(p.project)}`,
        p.courier && `Courier: ${esc(p.courier)}`,
        p.trackingNumber && `Tracking: ${esc(p.trackingNumber)}`,
        p.notes && `Notes: ${esc(p.notes)}`,
      ]
        .filter(Boolean)
        .join("<br>");
      const img = p.cid ? `<img src="cid:${p.cid}" width="90" style="border-radius:6px;display:block">` : "";
      return `<tr>
  <td style="padding:10px;border-bottom:1px solid #e5e7eb;vertical-align:top">${img}</td>
  <td style="padding:10px;border-bottom:1px solid #e5e7eb;vertical-align:top;font-size:14px;line-height:1.5">
    <b>${esc(p.itemName)}</b>${p.quantity > 1 ? ` &times;${p.quantity}` : ""}
    <span style="color:#6b7280">&middot; ${esc(p.refCode)} &middot; ${showDay ? fmtDay(p.receivedAt) + ", " : ""}${fmtTime(p.receivedAt)}</span><br>${meta}
  </td></tr>`;
    })
    .join("\n");
}

export function digestHtml(c: DigestContext): string {
  const section = (title: string, list: DigestParcel[], showDay: boolean) =>
    list.length
      ? `<h3 style="margin:24px 0 6px;font-size:16px">${title} (${list.length})</h3>
<table cellspacing="0" cellpadding="0" width="100%" style="border-top:1px solid #e5e7eb">${rows(list, showDay)}</table>`
      : "";
  return `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:680px;color:#111827">
<h2 style="margin:0 0 4px">Parcels waiting for pickup</h2>
<div style="color:#6b7280">${fmtDate(c.date)}</div>
<p>Hello,</p>
<p>${c.today.length} parcel${c.today.length === 1 ? " was" : "s were"} received at the logistics desk today and
${c.today.length === 1 ? "has" : "have"} not been collected yet.${c.earlier.length ? ` ${c.earlier.length} more from earlier days ${c.earlier.length === 1 ? "is" : "are"} also still waiting.` : ""}
Please collect them from the logistics team.</p>
${section("Received today", c.today, false)}
${section("Still waiting from earlier days", c.earlier, true)}
<p style="margin-top:24px">Regards,<br>PMC Parcel Desk</p>
</div>`;
}

export function digestText(c: DigestContext): string {
  const line = (p: DigestParcel) =>
    `- ${p.itemName}${p.quantity > 1 ? ` x${p.quantity}` : ""} [${p.refCode}] from ${p.sender}, for ${p.recipient}${p.project ? `, project ${p.project}` : ""}`;
  return [
    `Parcels waiting for pickup - ${fmtDate(c.date)}`,
    "",
    `Received today (${c.today.length}):`,
    ...c.today.map(line),
    ...(c.earlier.length ? ["", `Still waiting from earlier days (${c.earlier.length}):`, ...c.earlier.map(line)] : []),
    "",
    "Regards,",
    "PMC Parcel Desk",
  ].join("\n");
}
