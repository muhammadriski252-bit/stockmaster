import { withSupabase } from "npm:@supabase/server@1";

const PT = ["Utama","Depan kemasan","Belakang kemasan","Label / merek","Tambahan"];
// Daftar izin yang dikenal. Apa pun di luar daftar ini dibuang.
const PERMS: Record<string, string[]> = {
  katalog: ["foto","kode","deskripsi","supplier","kategori","merek"],
  opname: ["sesi","sistem","fisik","selisih","status","supplier","kategori","merek","lokasi"],
  penanganan: ["kode","info","status","supplier","kategori","merek","keterangan","pasangan"],
  lokasi: ["rak","detail","ket","barang","kode","supplier","kategori","merek","sekat"],
};
const LEG: Record<string, string> = { "Plus-minus":"Selisih barang", "Service":"Retur/Service ke supplier",
  "Pengembalian ke supplier":"Retur/Service ke supplier", "Pengembalian ke gudang":"Retur/Service ke gudang" };
const json = (b: unknown, status = 200) =>
  Response.json(b, { status, headers: { "Cache-Control": "no-store" } });
const fail = (message: string, status: number, extra = {}) => json({ ok: false, message, ...extra }, status);
const hex = (a: Uint8Array) => [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));
const pinHash = async (pin: string, salt: string) => {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hex(new Uint8Array(await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256)));
};
const must = <T extends { error: unknown }>(r: T) => { if (r.error) throw r.error; return r; };
const all = async (make: () => any) => {
  const out: any[] = [];
  for (let i = 0; i < 100; i++) {
    const { data } = must(await make().order("id").range(i * 1000, i * 1000 + 999)) as any;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
};

function cleanPerms(p: any) {
  const out: any = {};
  for (const [s, keys] of Object.entries(PERMS)) {
    if (!p?.[s] || typeof p[s] !== "object") continue;
    out[s] = Object.fromEntries(keys.map((k) => [k, p[s][k] === true]));
  }
  return out;
}
function cleanMeta(raw: any, base: any = {}) {
  const m = { ...(base || {}) };
  if (!raw || typeof raw !== "object") return m;
  if (Object.prototype.hasOwnProperty.call(raw, "maxAccess")) {
    const n = raw.maxAccess === null || raw.maxAccess === "" ? null : Number(raw.maxAccess);
    if (n !== null && (!Number.isInteger(n) || n < 1 || n > 10000)) throw new Error("Batas akses tidak valid");
    m.maxAccess = n;
  }
  for (const key of ["startsAt", "endsAt"] as const) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) {
      const v = raw[key] == null || raw[key] === "" ? null : String(raw[key]);
      if (v && Number.isNaN(Date.parse(v))) throw new Error("Jadwal link tidak valid");
      m[key] = v;
    }
  }
  if (Object.prototype.hasOwnProperty.call(raw, "group")) m.group = String(raw.group ?? "").trim().slice(0, 40);
  if (Object.prototype.hasOwnProperty.call(raw, "favorite")) m.favorite = raw.favorite === true;
  if (Object.prototype.hasOwnProperty.call(raw, "archived")) m.archived = raw.archived === true;
  for (const key of ["recipient", "purpose", "recipientType", "recipientLabel"] as const) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) m[key] = String(raw[key] ?? "").trim().slice(0, key === "purpose" ? 120 : key === "recipientLabel" ? 100 : 80);
  }
  if (Object.prototype.hasOwnProperty.call(raw, "reminderAt")) {
    const v = raw.reminderAt == null || raw.reminderAt === "" ? null : String(raw.reminderAt);
    if (v && Number.isNaN(Date.parse(v))) throw new Error("Waktu pengingat tidak valid");
    m.reminderAt = v;
  }
  if (Object.prototype.hasOwnProperty.call(raw, "recipientFavorite")) m.recipientFavorite = raw.recipientFavorite === true;
  for (const key of ["catalogSuppliers", "catalogCats"] as const) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) {
      const rows = Array.isArray(raw[key]) ? raw[key].slice(0, 500) : [];
      m[key] = rows.map((x: any) => ({
        id: String(x?.id ?? "").slice(0, 100),
        nama: String(x?.nama ?? "").trim().slice(0, 120),
      })).filter((x: any) => x.id && x.nama);
    }
  }
  if (Object.prototype.hasOwnProperty.call(raw, "watermark")) m.watermark = String(raw.watermark ?? "").trim().slice(0, 80);
  return m;
}

// Link lama (permissions kosong) tetap berarti katalog lengkap seperti sebelumnya.
function readPerms(raw: any) {
  const p = cleanPerms(raw);
  if (Object.keys(p).length) return { p, dl: raw?._unduh === true };
  return { p: { katalog: Object.fromEntries(["foto","kode","deskripsi","supplier","kategori"].map((k) => [k, true])) } as any, dl: true };
}

const term = (b: any) => String(b.q ?? "").trim().slice(0, 60);
const pageNo = (b: any) => Math.min(Math.max(Math.trunc(Number(b.page)) || 0, 0), 2000);
const match = (s: string, ...v: unknown[]) => !s || v.some((x) => String(x ?? "").toLowerCase().includes(s.toLowerCase()));
const slice = (l: any[], page: number) => l.slice(page * 50, page * 50 + 50);

const names = async (db: any, kind: string, fallback: any[] = []) => {
  const live = await all(() => db.from("records")
    .select("id,nama:data->>nama,del:data->>del").eq("kind", kind));
  // Older installations may not have synced supplier/category master records yet.
  // Keep the link's ID-to-name map as a fallback, but always prefer live server rows.
  return live.length ? live : fallback;
};
const isDeleted = (v: any) => v === true || String(v ?? "").trim().toLowerCase() === "true" || String(v ?? "").trim() === "1";
const opts = (l: any[]) => l.filter((x) => !isDeleted(x.del) && String(x.nama ?? "").trim())
  .map((x) => ({ id: x.id, nama: String(x.nama).trim() }))
  .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
// Barang terhapus disembunyikan, barang Nonaktif diberi label (di semua menu).
async function itemFlags(db: any) {
  const rows = await all(() => db.from("records").select("id,del:data->>del,status:data->>status")
    .eq("kind", "items").or("data->>del.not.is.null,data->>status.eq.Nonaktif"));
  return { del: new Set(rows.filter((r) => r.del).map((r) => r.id)),
           off: new Set(rows.filter((r) => !r.del).map((r) => r.id)) };
}

async function katalog(db: any, b: any, can: any, dl: boolean) {
  const page = pageNo(b);
  let q = db.from("records").select("id,data,updated_at").eq("kind", "items").is("data->>del", null);
  const s = term(b).replace(/[,()"\\\\*%]/g, "_");
  const fields = can.kode ? ["nama","sku","kode"] : ["nama"];
  if (s) q = q.or(fields.map((f) => `data->>${f}.ilike.*${s}*`).join(","));
  // Filter supplier/kategori dilakukan setelah membaca master ID + nama agar tidak gagal
  // ketika data lama menyimpan nama supplier, sementara data baru menyimpan supplierId.
  const allRows = await all(() => q.order("data->>nama").order("id"));
  const meta = b._catalogMaster ?? {};
  const sups = can.supplier ? await names(db, "suppliers", meta.catalogSuppliers) : [];
  const catsAll = can.kategori ? await names(db, "cats", meta.catalogCats) : [];
  const SM = new Map(sups.map((x: any) => [String(x.id), String(x.nama)]));
  const supplierByName = new Map(sups.map((x: any) => [String(x.nama).trim().toLocaleLowerCase("id"), String(x.id)]));
  const selectedSupplier = b.sup ? (SM.has(String(b.sup)) ? String(b.sup) : supplierByName.get(String(b.sup).trim().toLocaleLowerCase("id")) || "") : "";
  const supplierMatches = (d: any) => {
    if (!b.sup || !can.supplier) return true;
    const sid = String(d.supplierId ?? "");
    const sname = String(d.supplier ?? d.namaSupplier ?? "").trim().toLocaleLowerCase("id");
    return (selectedSupplier && sid === selectedSupplier) || sid === String(b.sup) ||
      sname === String(b.sup).trim().toLocaleLowerCase("id") ||
      (selectedSupplier && sname === String(SM.get(selectedSupplier) ?? "").trim().toLocaleLowerCase("id"));
  };
  let rows = allRows.filter((r: any) => supplierMatches(r.data));
  const supplierCategoryIds = new Set(rows.map((r: any) => String(r.data?.kategoriId ?? "")).filter(Boolean));
  let cats = b.sup && can.supplier && can.kategori
    ? catsAll.filter((x: any) => supplierCategoryIds.has(String(x.id))) : catsAll;
  if (can.kategori && b.cat) rows = rows.filter((r: any) => String(r.data?.kategoriId ?? "") === String(b.cat));
  if (can.merek && b.brand) {
    const brand = String(b.brand).trim().toLocaleLowerCase("id");
    rows = rows.filter((r: any) => String(r.data?.merek ?? r.data?.merk ?? r.data?.brand ?? "").trim().toLocaleLowerCase("id") === brand);
  }
  rows.sort((a: any, b: any) => String(a.data?.nama ?? "").localeCompare(String(b.data?.nama ?? ""), "id") || String(a.id).localeCompare(String(b.id)));
  const count = rows.length;
  rows = rows.slice(page * 50, page * 50 + 50);
  const brandRows = can.merek ? (b.sup && can.supplier
    ? allRows.filter((r: any) => supplierMatches(r.data))
    : allRows) : [];
  const brandNames = brandRows.map((x: any) => String(x.data?.merek ?? x.data?.merk ?? x.data?.brand ?? "").trim().replace(/\s+/g, " ")).filter(Boolean);
  const brands = [...new Set(brandNames)].sort((a: string, b: string) => a.localeCompare(b, "id"))
    .map((x: string) => ({ id: x, nama: x }));
  const CM = new Map(cats.map((x: any) => [String(x.id), String(x.nama)]));
  const ids = rows.map((r: any) => r.id);
  const photos: any[] = can.foto && ids.length ? (must(await db.from("records").select("id,data")
    .eq("kind", "photos").is("data->>del", null)
    .in("data->>item", ids).in("data->>type", PT).limit(1000)) as any).data : [];
  const paths = photos.flatMap((p: any) => dl ? [`th/${p.id}`, `ph/${p.id}`] : [`th/${p.id}`]);
  const signed = paths.length ? (must(await db.storage.from("photos").createSignedUrls(paths, 600)) as any).data : [];
  const url = new Map(signed.map((x: any) => [x.path, x.signedUrl]));
  photos.sort((a: any, b: any) => PT.indexOf(a.data.type) - PT.indexOf(b.data.type));
  const supplierCountRows = term(b)
    ? await all(() => db.from("records").select("id,data").eq("kind", "items").is("data->>del", null).order("id"))
    : allRows;
  // Sebagian data lama menyimpan nama supplier langsung di barang, tanpa master suppliers.
  // Bentuk opsi dari master + seluruh barang agar supplier tetap dapat dicari.
  const supplierMap = new Map<string, { id: string; nama: string; jumlah: number }>();
  for (const s of opts(sups)) {
    supplierMap.set(String(s.id), { id: String(s.id), nama: String(s.nama), jumlah: 0 });
  }
  const masterByName = new Map([...supplierMap.values()].map(s => [s.nama.trim().toLocaleLowerCase("id"), s]));
  const itemCounts = new Map<string, number>();
  for (const row of supplierCountRows) {
    const d: any = row.data || {};
    const sid = String(d.supplierId ?? "").trim();
    const name = String(d.supplier ?? d.namaSupplier ?? d.supplierName ?? "").trim().replace(/\\s+/g, " ");
    let key = sid || name;
    if (!key) continue;
    const master = sid ? supplierMap.get(sid) : masterByName.get(name.toLocaleLowerCase("id"));
    if (master) key = master.id;
    itemCounts.set(key, (itemCounts.get(key) || 0) + 1);
    if (!supplierMap.has(key)) supplierMap.set(key, { id: key, nama: name || sid, jumlah: 0 });
    if (name && !supplierMap.get(key)!.nama) supplierMap.get(key)!.nama = name;
  }
  const supplierList = [...supplierMap.values()].map(s => ({ ...s, jumlah: itemCounts.get(s.id) || 0 }))
    .filter(s => s.nama).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  return {
    total: count, page, suppliers: supplierList, cats: opts(cats), brands,
    items: rows.map(({ id, data: d, updated_at }: any) => ({
      nama: d.nama ?? "", nonaktif: d.status === "Nonaktif",
      ...(can.kode && { kode: d.sku || d.kode || "" }),
      ...(can.deskripsi && { deskripsi: d.deskripsiPublik ?? "" }),
      ...(can.supplier && { supplier: SM.get(String(d.supplierId ?? "")) ?? String(d.supplier ?? d.namaSupplier ?? "") }),
      ...(can.kategori && { kategori: CM.get(String(d.kategoriId ?? "")) ?? String(d.kategori ?? "") }),
      ...(can.merek && { merek: String(d.merek ?? d.merk ?? d.brand ?? "").trim().replace(/\s+/g, " ") }),
      changedSinceShare: !!(b._shareCreatedAt && updated_at && new Date(updated_at) > new Date(b._shareCreatedAt)),
      ...(can.foto && { foto: photos.filter((p: any) => p.data.item === id)
        .map((p: any) => ({ th: url.get(`th/${p.id}`), ...(dl && { ph: url.get(`ph/${p.id}`) }) })) }),
    })),
  };
}

// Sama dengan hitungan di aplikasi utama.
const eff = (l: any) => l.auto ? null : l.final != null ? l.rounds?.[l.final]
  : (l.rounds ?? []).reduce((m: any, r: any) => r.void || (m && String(r.at) < String(m.at)) ? m : r, undefined);
const phys = (l: any) => l.auto ? 0 : eff(l)?.v ?? null;
function stat(l: any) {
  if (l.recount) return "Perlu Recount";
  if (eff(l)?.nf) return "Tidak ditemukan";
  const p = phys(l);
  if (p == null) return "Belum dihitung";
  if (l.sys == null) return "Saldo Belum Tersedia";
  return p === l.sys ? "Sesuai" : p < l.sys ? "Kurang" : "Lebih";
}

async function opname(db: any, b: any, can: any) {
  const page = pageNo(b), s = term(b), from = String(b.from ?? "").slice(0, 10), to = String(b.to ?? "").slice(0, 10);
  let ses = (must(await db.from("records")
    .select("id,no:data->>no,at:data->>at,done:data->>done,doneAt:data->>doneAt,sup:data->>sup,snapAt:data->>snapAt,updated_at")
    .eq("kind", "sos").is("data->>del", null).order("data->>at", { ascending: false }).limit(200)) as any).data;
  if (from) ses = ses.filter((x: any) => String(x.at ?? "").slice(0, 10) >= from);
  if (to) ses = ses.filter((x: any) => String(x.at ?? "").slice(0, 10) <= to);
  const cur = ses.find((x: any) => x.id === b.sid) ?? ses[0];
  const sessions = ses.map((x: any) => ({ id: x.id, nama: x.no }));
  if (!cur) return { total: 0, page: 0, sessions, items: [], suppliers: [], cats: [], brands: [], locations: [] };
  const { data: row } = must(await db.from("records").select("data,updated_at").eq("kind", "sos").eq("id", cur.id).single()) as any;
  const f = await itemFlags(db);
  const rawLines = (row.data.lines ?? []).filter((l: any) => !l.batal && !f.del.has(l.itemId));
  const ids = [...new Set(rawLines.map((l: any) => l.itemId).filter(Boolean))];
  const itemRows = ids.length ? await all(() => db.from("records").select("id,data").eq("kind", "items").in("id", ids)) : [];
  const itemMap = new Map(itemRows.map((x: any) => [x.id, x.data]));
  const sups = can.supplier ? await names(db, "suppliers", b._catalogMaster?.catalogSuppliers) : [];
  const cats = can.kategori ? await names(db, "cats", b._catalogMaster?.catalogCats) : [];
  const SM = new Map(sups.map((x) => [x.id, x.nama])), CM = new Map(cats.map((x) => [x.id, x.nama]));
  const supplierIds = new Map(sups.map((x) => [x.nama, x.id]));
  const brandNames = [...new Set(rawLines.map((l: any) => { const d: any = itemMap.get(l.itemId) || {}; return d.merek || d.merk || d.brand || l.merek; }).filter(Boolean))].sort();
  const brands = can.merek ? brandNames.map((x: string) => ({ id: x, nama: x })) : [];
  const locRows = rawLines.flatMap((l: any) => l.locationCounts || []).map((x: any) => ({
    id: x.locationId || x.locationCode || x.locationName, nama: x.locationName || x.locationCode || x.locationId
  })).filter((x: any) => x.id && x.nama);
  const locations = can.lokasi ? [...new Map(locRows.map((x: any) => [x.id, x])).values()] : [];
  const lines = rawLines.filter((l: any) => {
    const d: any = itemMap.get(l.itemId) || {}, brand = d.merek || d.merk || d.brand || l.merek || "";
    const supId = d.supplierId || supplierIds.get(l.supplier) || "", supName = l.supplier || SM.get(supId) || "";
    if (!match(s, l.nama, l.sku, l.kode)) return false;
    if (b.item && !match(String(b.item), l.itemId, l.nama, l.sku, l.kode)) return false;
    if (can.supplier && b.sup && supId !== b.sup && supName !== b.sup) return false;
    if (can.kategori && b.cat && d.kategoriId !== b.cat) return false;
    if (can.merek && b.brand && brand !== b.brand) return false;
    if (can.lokasi && b.locFilter && !(l.locationCounts || []).some((x: any) =>
      [x.locationId, x.locationCode, x.locationName].some((v) => String(v ?? "") === String(b.locFilter)))) return false;
    if (can.status && b.st && stat(l) !== b.st) return false;
    if (can.selisih && b.disc) {
      const p = phys(l), sys = l.sys;
      if (b.disc === "plus" && !(p != null && sys != null && p > sys)) return false;
      if (b.disc === "minus" && !(p != null && sys != null && p < sys)) return false;
      if (b.disc === "equal" && !(p != null && sys != null && p === sys)) return false;
      if (b.disc === "unresolved" && !(p == null || sys == null)) return false;
    }
    return true;
  });
  return {
    total: lines.length, page, sessions, sid: cur.id,
    suppliers: opts(sups), cats: opts(cats), brands, locations,
    discrepancies: can.selisih ? [{id:"plus",nama:"Lebih"},{id:"minus",nama:"Kurang"},{id:"equal",nama:"Sesuai"},{id:"unresolved",nama:"Belum selesai"}] : [],
    ...(can.sesi && { sesi: { nomor: cur.no, selesai: cur.done === "true", mulai: cur.at, akhir: cur.doneAt, cakupan: cur.sup, snapshot: cur.snapAt } }),
    items: slice(lines, page).map((l: any) => {
      const p = phys(l), d: any = itemMap.get(l.itemId) || {}, supId = d.supplierId || "";
      return {
        nama: l.nama ?? "", kode: l.sku || l.kode || "", nonaktif: f.off.has(l.itemId),
        ...(can.sistem && { sistem: l.sys ?? null }),
        ...(can.fisik && { fisik: p }),
        ...(can.selisih && { selisih: p == null || l.sys == null ? null : p - l.sys }),
        ...(can.status && { status: stat(l) }),
        ...(can.supplier && { supplier: l.supplier || SM.get(supId) || "" }),
        ...(can.kategori && { kategori: CM.get(d.kategoriId) || "" }),
        ...(can.merek && { merek: d.merek || d.merk || d.brand || l.merek || "" }),
        ...(can.lokasi && { lokasi: (l.locationCounts || []).map((x: any) => x.locationName || x.locationCode || x.locationId).filter(Boolean).join(", ") }),
        changedSinceShare: !!(b._shareCreatedAt && row.updated_at && new Date(row.updated_at) > new Date(b._shareCreatedAt)),
      };
    }),
  };
}

const PAIR = "Pasangan Plus-Minus";
// Kolom catatan dan riwayat pasangan tidak pernah dikirim.
async function pasangan(db: any, b: any, can: any, f: any) {
  const page = pageNo(b), s = term(b);
  const list = (await all(() => db.from("records").select("id,data").eq("kind", "pairs").is("data->>del", null)))
    .map(({ data: x }: any) => {
      const sisa = Math.round((x.rows ?? []).reduce((t: number, r: any) => t + Math.sign(r.sel) * r.jumlah, 0) * 1000) / 1000;
      return { x, sisa, rows: (x.rows ?? []).filter((r: any) => !f.del.has(r.itemId)) };
    })
    .filter((p) => p.rows.length && (!s || p.rows.some((r: any) => match(s, r.nama, can.kode ? r.sku : ""))))
    .sort((a, b) => String(b.x.tanggal).localeCompare(String(a.x.tanggal)));
  return {
    total: list.length, page,
    items: slice(list, page).map(({ x, sisa, rows }) => ({
      nama: x.no ?? "", tanggal: x.tanggal ?? "",
      ...(can.status && { status: sisa === 0 ? "Seimbang" : "Belum seimbang" }),
      ...(can.keterangan && { alasan: x.alasan ?? "" }),
      baris: rows.map((r: any) => ({
        nama: r.nama ?? "", selisih: r.sel, jumlah: r.jumlah, nonaktif: f.off.has(r.itemId),
        ...(can.kode && { kode: r.sku ?? "" }), ...(can.supplier && { supplier: r.supplier ?? "" }),
      })),
    })),
  };
}

// "Catatan Saja" adalah memo internal, tidak dibagikan. catatan, pic, riwayat, tindak, pengajuan tidak pernah dikirim.
async function penanganan(db: any, b: any, can: any) {
  const page = pageNo(b), s = term(b), f = await itemFlags(db);
  const extra = can.pasangan ? [{ id: PAIR, nama: PAIR }] : [];
  let rows = (await all(() => db.from("records").select("id,data,updated_at").eq("kind", "notes").is("data->>del", null)))
    .map((r) => ({ ...r.data, _updatedAt: r.updated_at, jenis: LEG[r.data.jenis] ?? r.data.jenis, status: r.data.status || "Baru" }))
    .filter((n) => n.jenis !== "Catatan Saja" && !f.del.has(n.itemId));
  const ids = [...new Set(rows.map((n: any) => n.itemId).filter(Boolean))];
  const itemRows = ids.length ? await all(() => db.from("records").select("id,data").eq("kind", "items").in("id", ids)) : [];
  const itemMap = new Map(itemRows.map((x: any) => [x.id, x.data]));
  const sups = can.supplier ? await names(db, "suppliers", b._catalogMaster?.catalogSuppliers) : [], cats = can.kategori ? await names(db, "cats", b._catalogMaster?.catalogCats) : [];
  const SM = new Map(sups.map((x) => [x.id, x.nama])), CM = new Map(cats.map((x) => [x.id, x.nama]));
  const supplierIds = new Map(sups.map((x) => [x.nama, x.id]));
  const enriched = (n: any) => {
    const d: any = itemMap.get(n.itemId) || {};
    return { ...n, _supplierId: d.supplierId || supplierIds.get(n.supplier) || "", _supplier: n.supplier || SM.get(d.supplierId) || "",
      _categoryId: d.kategoriId || "", _category: CM.get(d.kategoriId) || "",
      _brand: n.merek || d.merek || d.merk || d.brand || "" };
  };
  rows = rows.map(enriched).filter((n: any) =>
    match(s, n.nama, can.kode ? n.sku : "") &&
    (!can.supplier || !b.sup || n._supplierId === b.sup || n._supplier === b.sup) &&
    (!can.kategori || !b.cat || n._categoryId === b.cat) &&
    (!can.merek || !b.brand || n._brand === b.brand) &&
    (!b.item || match(String(b.item), n.itemId, n.nama, n.sku, n.kode)));
  const uniq = (k: string) => [...new Set(rows.map((r: any) => r[k]).filter(Boolean))].sort().map((x) => ({ id: x, nama: x }));
  const jenisList = [...(can.info ? uniq("jenis") : []), ...extra], statusList = can.status ? uniq("status") : [];
  const brands = can.merek ? uniq("_brand") : [];
  if (can.pasangan && b.jn === PAIR) return { jenisList, statusList: [], ...await pasangan(db, b, can, f) };
  if (can.info && b.jn) rows = rows.filter((n: any) => n.jenis === b.jn);
  if (can.status && b.st) rows = rows.filter((n: any) => n.status === b.st);
  rows.sort((a: any, b: any) => String(b.tanggal ?? "").localeCompare(String(a.tanggal ?? "")) || String(a.nama).localeCompare(String(b.nama)));
  return {
    total: rows.length, page, jenisList, statusList, suppliers: opts(sups), cats: opts(cats), brands,
    items: slice(rows, page).map((n: any) => ({
      nama: n.nama ?? "", nonaktif: f.off.has(n.itemId),
      ...(can.kode && { kode: n.sku ?? "" }),
      ...(can.info && { jenis: n.jenis, jumlah: n.jumlah ?? null, tanggal: n.tanggal ?? "" }),
      ...(can.status && { status: n.status }),
      ...(can.supplier && { supplier: n._supplier ?? "" }),
      ...(can.kategori && { kategori: n._category ?? "" }),
      ...(can.merek && { merek: n._brand ?? "" }),
      changedSinceShare: !!(b._shareCreatedAt && n._updatedAt && new Date(n._updatedAt) > new Date(b._shareCreatedAt)),
      ...(can.keterangan && { alasan: n.alasan ?? "", kondisi: n.kondisi ?? "", kerusakan: n.kerusakan ?? "" }),
    })),
  };
}

async function lokasi(db: any, b: any, can: any) {
  const page = pageNo(b), s = term(b);
  const locs = (await all(() => db.from("records").select("id,data,updated_at").eq("kind", "locs").is("data->>del", null)))
    .map((r) => ({ ...r.data, id: r.id, _updatedAt: r.updated_at }))
    .sort((a, b) => String(a.kode).localeCompare(String(b.kode), "id", { numeric: true }));
  const info = (x: any) => ({
    id: x.id, nama: x.nama ?? "", kodeLokasi: x.kode ?? "", nonaktif: (x.status || "Aktif") !== "Aktif",
    ...(can.rak && { rak: x.rak ?? "" }),
    ...(can.detail && { jenis: x.jenis || "Rak", area: x.area ?? "", tingkat: x.tingkat ?? "" }),
    ...(can.sekat && { sekat: x.sekat ?? x.section ?? "" }),
    ...(can.ket && { keterangan: x.ket ?? "" }),
    changedSinceShare: !!(b._shareCreatedAt && x._updatedAt && new Date(x._updatedAt) > new Date(b._shareCreatedAt)),
  });
  const racks = can.rak ? [...new Set(locs.map((x) => x.rak).filter(Boolean))].sort().map((x) => ({id:x,nama:x})) : [];
  const tiers = can.detail ? [...new Set(locs.map((x) => x.tingkat).filter(Boolean))].sort().map((x) => ({id:x,nama:x})) : [];
  const sections = can.sekat ? [...new Set(locs.map((x) => x.sekat || x.section).filter(Boolean))].sort().map((x) => ({id:x,nama:x})) : [];
  const cur = can.barang && b.loc ? locs.find((x) => x.id === b.loc) : null;
  if (cur) {
    let q = db.from("records").select("id,data,updated_at", { count: "exact" }).eq("kind", "items")
      .is("data->>del", null).eq("data->>lokasiId", cur.id);
    const t = (b.item || s).replace(/[,()"\\*%]/g, "_");
    if (t) q = q.or((can.kode ? ["nama","sku","kode"] : ["nama"]).map((f) => `data->>${f}.ilike.*${t}*`).join(","));
    if (can.supplier && b.sup) q = q.eq("data->>supplierId", String(b.sup));
    if (can.kategori && b.cat) q = q.eq("data->>kategoriId", String(b.cat));
    if (can.merek && b.brand) q = q.eq("data->>merek", String(b.brand));
    const { data, count } = must(await q.order("data->>nama").order("id").range(page * 50, page * 50 + 49)) as any;
    const sups = can.supplier ? await names(db, "suppliers", b._catalogMaster?.catalogSuppliers) : [], cats = can.kategori ? await names(db, "cats", b._catalogMaster?.catalogCats) : [];
    const SM = new Map(sups.map((x) => [x.id, x.nama])), CM = new Map(cats.map((x) => [x.id, x.nama]));
    const brandRows = can.merek ? await all(() => db.from("records").select("id,merek:data->>merek,merk:data->>merk,brand:data->>brand")
      .eq("kind", "items").is("data->>del", null).eq("data->>lokasiId", cur.id)) : [];
    const brands = [...new Set(brandRows.map((x: any) => x.merek || x.merk || x.brand).filter(Boolean))]
      .sort((a: string, b: string) => a.localeCompare(b, "id")).map((x: string) => ({id:x,nama:x}));
    return { total: count, page, lokasi: info(cur), suppliers: opts(sups), cats: opts(cats), brands,
      items: data.map(({ data: d, updated_at }: any) => ({
        nama: d.nama ?? "", nonaktif: d.status === "Nonaktif",
        ...(can.kode && { kode: d.sku || d.kode || "" }),
        ...(can.supplier && { supplier: SM.get(d.supplierId) || "" }),
        ...(can.kategori && { kategori: CM.get(d.kategoriId) || "" }),
        ...(can.merek && { merek: d.merek || d.merk || d.brand || "" }),
        changedSinceShare: !!(b._shareCreatedAt && updated_at && new Date(updated_at) > new Date(b._shareCreatedAt)),
      })) };
  }
  const list = locs.filter((x) => match(s, x.nama, x.kode, can.rak ? x.rak : "", can.detail ? x.area : "") &&
    (!can.rak || !b.rack || String(x.rak || "") === String(b.rack)) &&
    (!can.detail || !b.tier || String(x.tingkat || "") === String(b.tier)) &&
    (!can.sekat || !b.sectionNo || String(x.sekat || x.section || "") === String(b.sectionNo)));
  return { total: list.length, page, bisaBuka: !!can.barang, racks, tiers, sections, items: slice(list, page).map(info) };
}

const SECTIONS: Record<string, any> = { katalog, opname, penanganan, lokasi };

async function render(db: any, b: any, perms: any, dl: boolean, title: string, watermark = "", reference = "") {
  const menus = Object.keys(PERMS).filter((s) => perms[s]);
  const section = b.section ? String(b.section) : menus[0];
  if (!menus.includes(section)) return fail("Menu ini tidak dibagikan", 403);
  const data = await SECTIONS[section](db, b, perms[section], dl);
  return json({ ok: true, title, menus, section, can: perms[section], download: dl, watermark,
    reference, summary: { menuCount: menus.length, menus, downloadAllowed: dl }, ...data });
}

async function track(db: any, b: any) {
  if (typeof b.token !== "string" || !/^[0-9a-f]{64}$/.test(b.token)) return fail("Link tidak berlaku", 404);
  const { data: link } = must(await db.from("share_links")
    .select("id,permissions,is_active,expires_at,revoked_at")
    .eq("token_hash", await sha(b.token)).maybeSingle()) as any;
  if (!link || !link.is_active || link.revoked_at ||
      (link.expires_at && new Date(link.expires_at) <= new Date())) return fail("Link tidak berlaku", 404);
  const meta = link.permissions?._pb_meta ?? {};
  const now = Date.now();
  if (meta.startsAt && new Date(meta.startsAt).getTime() > now) return fail("Link belum aktif", 403);
  if (meta.endsAt && new Date(meta.endsAt).getTime() <= now) return fail("Link tidak berlaku", 404);
  const { p, dl } = readPerms(link.permissions);
  const section = String(b.section ?? "");
  if (b.event !== "download" || !dl || !p[section]) return fail("Unduhan tidak diizinkan", 403);
  const visitor = typeof b.visitorKey === "string" && b.visitorKey.length >= 8
    ? await sha(b.visitorKey.slice(0, 128)) : null;
  must(await db.from("share_access_logs").insert({
    link_id: link.id, event: "download", section, result: "success", visitor_key: visitor,
  }));
  return json({ ok: true });
}

async function view(db: any, b: any) {
  if (typeof b.token !== "string" || !/^[0-9a-f]{64}$/.test(b.token))
    return fail("Link tidak ditemukan atau token tidak valid", 404);
  const { data: link } = must(await db.from("share_links")
    .select("id,title,permissions,is_active,expires_at,revoked_at,created_at")
    .eq("token_hash", await sha(b.token)).maybeSingle()) as any;
  if (!link) return fail("Link tidak ditemukan atau token tidak valid", 404);
  if (link.revoked_at) return fail("Link sudah dicabut oleh Admin", 410);
  if (!link.is_active) return fail("Link dinonaktifkan oleh Admin", 410);
  if (link.expires_at && new Date(link.expires_at) <= new Date()) return fail("Masa berlaku link sudah habis", 410);
  const meta = link.permissions?._pb_meta ?? {};
  const now = Date.now();
  if (meta.startsAt && new Date(meta.startsAt).getTime() > now) return fail("Link belum aktif", 403);
  if (meta.endsAt && new Date(meta.endsAt).getTime() <= now) return fail("Link sudah dinonaktifkan sesuai jadwal", 410);
  if (Number.isInteger(meta.maxAccess) && meta.maxAccess > 0) {
    const { count } = must(await db.from("share_access_logs").select("id", { count: "exact", head: true })
      .eq("link_id", link.id).eq("event", "view").eq("result", "success")) as any;
    if ((count ?? 0) >= meta.maxAccess) return fail("Batas akses link sudah tercapai", 429);
  }

  const pin = link.permissions?._pin;
  if (pin) {
    const given = String(b.pin ?? "").slice(0, 20);
    if (!given) return fail("Masukkan PIN", 401, { pin: true });
    // Catat percobaan dulu, baru periksa: maksimal 5 gagal per 15 menit.
    const { data: tried } = must(await db.from("share_access_logs")
      .insert({ link_id: link.id, event: "pin", result: "fail" }).select("id").single()) as any;
    const { count } = must(await db.from("share_access_logs").select("id", { count: "exact", head: true })
      .eq("link_id", link.id).eq("event", "pin").eq("result", "fail")
      .gte("created_at", new Date(Date.now() - 9e5).toISOString())) as any;
    if (count > 5) {
      must(await db.from("share_access_logs").delete().eq("id", tried.id));
      return fail("Terlalu banyak percobaan. Coba lagi 15 menit lagi.", 429, { pin: true });
    }
    if (await pinHash(given, pin.salt) !== pin.hash) return fail("PIN salah", 401, { pin: true });
    must(await db.from("share_access_logs").delete().eq("id", tried.id));
  }

  const { p, dl } = readPerms(link.permissions);
  b._shareCreatedAt = link.created_at;
  // Use the latest server master records when present. Older app data may only
  // have supplier/category IDs in item rows, so preserve the link's ID-name map
  // as a fallback instead of replacing it with an empty array.
  b._catalogMaster = link.permissions?._pb_meta ?? {};
  const res = await render(db, b, p, dl, link.title, String(link.permissions?._pb_meta?.watermark ?? "").slice(0, 80), "PB-" + String(link.id).replace(/-/g, "").slice(0, 8).toUpperCase());
  if (res.ok && !b.refresh && !pageNo(b) && !term(b) && !b.sup && !b.cat && !b.st && !b.jn && !b.loc && !b.sid) {
    const visitor = typeof b.visitorKey === "string" && b.visitorKey.length >= 8
      ? await sha(b.visitorKey.slice(0, 128)) : null;
    await db.from("share_access_logs").insert({ link_id: link.id, event: "view",
      section: b.section ? String(b.section) : Object.keys(p)[0], visitor_key: visitor });
    await db.from("share_links").update({ last_access_at: new Date().toISOString() }).eq("id", link.id);
  }
  return res;
}

export default {
  fetch: withSupabase({ auth: ["user", "none"] }, async (req, ctx) => {
    try {
      if (req.method !== "GET" && req.method !== "POST") return fail("Method tidak diizinkan", 405);
      const db = ctx.supabaseAdmin as any;
      const b = req.method === "POST" ? (await req.json().catch(() => ({})) ?? {}) : {};
      if (b.action === "view") return await view(db, b);
      if (b.action === "track") return await track(db, b);

      // Semua di bawah ini khusus Admin.
      const uid = ctx.userClaims?.id;
      if (!uid) return fail("Silakan masuk", 401);
      const { data: p } = must(await db.from("profiles").select("role").eq("id", uid).maybeSingle()) as any;
      if (p?.role !== "admin") return fail("Akses khusus Admin", 403);
      if (req.method === "GET") return json({ ok: true, message: "Identitas Admin berhasil diverifikasi." });

      const now = new Date();
      if (b.action === "preview") {
        const perms = cleanPerms(b.permissions);
        if (!Object.keys(perms).length) return fail("Pilih minimal satu menu", 400);
        b._catalogMaster = cleanMeta(b.meta);
        return await render(db, b, perms, b.download === true, String(b.title ?? "").slice(0, 80) || "Pratinjau");
      }
      const auditSnapshot = (x: any) => {
        const p = readPerms(x?.permissions ?? {});
        return {
          title: x?.title ?? "", expires_at: x?.expires_at ?? null,
          is_active: x?.is_active ?? true, revoked_at: x?.revoked_at ?? null,
          permissions: p.p, download: p.dl, has_pin: !!x?.permissions?._pin,
          meta: x?.permissions?._pb_meta ?? {},
        };
      };
      const writeAudit = async (linkId: string, event: string, before: any, after: any) => {
        must(await db.from("share_access_logs").insert({
          link_id: linkId, event, section: "admin", result: "success", actor_id: uid,
          before_data: before, after_data: after,
        }));
      };
      if (b.action === "create") {
        let permissions: any = {};
        if (b.permissions !== undefined) {
          permissions = cleanPerms(b.permissions);
          if (!Object.keys(permissions).length) return fail("Pilih minimal satu menu", 400);
          permissions._unduh = b.download === true;
          if (b.meta !== undefined) permissions._pb_meta = cleanMeta(b.meta);
          const pin = String(b.pin ?? "");
          if (pin) {
            if (!/^[0-9A-Za-z]{4,20}$/.test(pin)) return fail("PIN harus 4-20 huruf/angka", 400);
            const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
            permissions._pin = { salt, hash: await pinHash(pin, salt) };
          }
        }
        const token = hex(crypto.getRandomValues(new Uint8Array(32)));
        const days = Math.min(Math.max(Number(b.days) || 0, 0), 365);
        const { data } = must(await db.from("share_links").insert({
          token_hash: await sha(token), created_by: uid, permissions,
          title: String(b.title ?? "").trim().slice(0, 80) || "Pusat Berbagi",
          expires_at: days ? new Date(now.getTime() + days * 864e5).toISOString() : null,
        }).select("id,title,permissions,is_active,expires_at,revoked_at").single()) as any;
        await writeAudit(data.id, "created", null, auditSnapshot(data));
        return json({ ok: true, id: data.id, token });
      }
      if (b.action === "list") {
        const { data } = must(await db.from("share_links")
          .select("id,title,permissions,is_active,expires_at,created_at,revoked_at,last_access_at")
          .order("created_at", { ascending: false }).limit(100)) as any;
        return json({ ok: true, links: data.map(({ permissions, ...l }: any) => {
          const r = readPerms(permissions);
          return { ...l, menus: Object.keys(r.p), permissions: r.p, pb_meta: permissions?._pb_meta ?? {},
            download: r.dl, pin: !!permissions?._pin };
        }) });
      }
      if (b.action === "update") {
        const id = String(b.id ?? "");
        if (!id) return fail("ID link tidak valid", 400);
        const { data: old } = must(await db.from("share_links").select("title,permissions,expires_at,is_active,revoked_at")
          .eq("id", id).maybeSingle()) as any;
        if (!old) return fail("Link tidak ditemukan", 404);
        const patch: any = { updated_at: now.toISOString() };
        if (Object.prototype.hasOwnProperty.call(b, "title")) {
          const title = String(b.title ?? "").trim().slice(0, 80);
          if (!title) return fail("Judul link wajib diisi", 400);
          patch.title = title;
        }
        if (Object.prototype.hasOwnProperty.call(b, "expires_at")) {
          const v = b.expires_at == null || b.expires_at === "" ? null : new Date(b.expires_at);
          if (v && Number.isNaN(+v)) return fail("Masa berlaku tidak valid", 400);
          patch.expires_at = v ? v.toISOString() : null;
        }
        let permissions = { ...(old.permissions ?? {}) };
        if (b.permissions !== undefined) {
          const p = cleanPerms(b.permissions);
          if (!Object.keys(p).length) return fail("Pilih minimal satu menu", 400);
          permissions = { ...p, _unduh: b.download === true };
          if (old.permissions?._pin) permissions._pin = old.permissions._pin;
          if (old.permissions?._pb_meta) permissions._pb_meta = old.permissions._pb_meta;
        }
        if (b.meta !== undefined) permissions._pb_meta = cleanMeta(b.meta, permissions._pb_meta);
        if (b.permissions !== undefined || b.meta !== undefined) patch.permissions = permissions;
        must(await db.from("share_links").update(patch).eq("id", id));
        const { data: updated } = must(await db.from("share_links")
          .select("title,permissions,expires_at,is_active,revoked_at").eq("id", id).single()) as any;
        await writeAudit(id, "updated", auditSnapshot(old), auditSnapshot(updated));
        return json({ ok: true });
      }
      if (b.action === "check") {
        const id = String(b.id ?? "");
        if (!id) return fail("ID link tidak valid", 400);
        const { data: link } = must(await db.from("share_links")
          .select("id,title,permissions,is_active,expires_at,revoked_at,created_at,last_access_at")
          .eq("id", id).maybeSingle()) as any;
        if (!link) return json({ ok: true, exists: false, tokenMatches: false, canView: false, warnings: ["Link tidak ditemukan di server."] });
        const tokenMatches = typeof b.token === "string" && /^[0-9a-f]{64}$/.test(b.token) &&
          await sha(b.token) === (await db.from("share_links").select("token_hash").eq("id", id).single()).data?.token_hash;
        const r = readPerms(link.permissions);
        const allowed = new Set(Object.values(PERMS).flat());
        const unknown = Object.entries(link.permissions ?? {}).filter(([k]) => !k.startsWith("_") && !PERMS[k]);
        const expired = !!link.expires_at && new Date(link.expires_at) <= new Date();
        const meta = link.permissions?._pb_meta ?? {};
        const scheduled = !!meta.endsAt && new Date(meta.endsAt) <= new Date();
        const notStarted = !!meta.startsAt && new Date(meta.startsAt) > new Date();
        const warnings: string[] = [];
        if (!tokenMatches) warnings.push("Token lokal tidak cocok dengan hash token di server.");
        if (!link.is_active || link.revoked_at) warnings.push("Link sudah dinonaktifkan atau dicabut.");
        if (expired || scheduled) warnings.push("Masa berlaku link sudah berakhir.");
        if (notStarted) warnings.push("Link belum mencapai jadwal aktivasi.");
        if (unknown.length) warnings.push("Terdapat kunci izin yang tidak dikenal.");
        if (!Object.keys(r.p).length) warnings.push("Tidak ada menu yang diizinkan.");
        if (!link.expires_at) warnings.push("Link tidak memiliki masa kedaluwarsa.");
        return json({ ok: true, exists: true, title: link.title, tokenMatches,
          canView: tokenMatches && link.is_active && !link.revoked_at && !expired && !scheduled && !notStarted,
          expired, active: link.is_active && !link.revoked_at, permissions: r.p, download: r.dl,
          hasPin: !!link.permissions?._pin, lastAccessAt: link.last_access_at,
          permissionValid: !unknown.length && Object.keys(r.p).length > 0, warnings });
      }
      if (b.action === "stats") {
        const id = String(b.id ?? "");
        if (!id) return fail("ID link tidak valid", 400);
        const rows = await all(() => db.from("share_access_logs")
          .select("event,section,result,created_at,visitor_key").eq("link_id", id));
        const views = rows.filter((x: any) => x.event === "view" && x.result === "success");
        const downloads = rows.filter((x: any) => x.event === "download" && x.result === "success");
        const failedPin = rows.filter((x: any) => x.event === "pin" && x.result === "fail");
        const unique = new Set(views.map((x: any) => x.visitor_key).filter(Boolean));
        const byHour: Record<string, number> = {}, byDay: Record<string, number> = {}, bySection: Record<string, number> = {};
        const offset = Math.min(840, Math.max(-840, Math.trunc(Number(b.timezoneOffset) || 0)));
        for (const x of views) {
          const d = new Date(new Date(x.created_at).getTime() + offset * 60000);
          if (Number.isNaN(+d)) continue;
          const h = String(d.getUTCHours()).padStart(2, "0") + ":00";
          const day = d.toISOString().slice(0, 10);
          byHour[h] = (byHour[h] ?? 0) + 1;
          byDay[day] = (byDay[day] ?? 0) + 1;
          const sec = String(x.section ?? "lainnya");
          bySection[sec] = (bySection[sec] ?? 0) + 1;
        }
        const times = views.map((x: any) => x.created_at).sort();
        const recentEvents = [...rows].sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at)))
          .slice(0, 100).map((x: any) => ({ event: x.event, section: x.section, result: x.result, created_at: x.created_at }));
        const nowMs = Date.now();
        const recentViews = views.filter((x: any) => nowMs - new Date(x.created_at).getTime() <= 5 * 60000);
        const recentPins = failedPin.filter((x: any) => nowMs - new Date(x.created_at).getTime() <= 15 * 60000);
        const recentDownloads = downloads.filter((x: any) => nowMs - new Date(x.created_at).getTime() <= 5 * 60000);
        const anomalies: string[] = [];
        if (recentViews.length >= 10) anomalies.push("Lonjakan akses: 10 atau lebih pembukaan dalam 5 menit terakhir.");
        if (recentPins.length >= 5) anomalies.push("Percobaan PIN gagal berulang dalam 15 menit terakhir.");
        if (recentDownloads.length >= 10) anomalies.push("Lonjakan unduhan: 10 atau lebih unduhan dalam 5 menit terakhir.");
        return json({ ok: true, totalViews: views.length, uniqueVisitors: unique.size,
          firstAccess: times[0] ?? null, lastAccess: times[times.length - 1] ?? null,
          downloads: downloads.length, failedPin: failedPin.length, byHour, byDay, bySection,
          recentEvents, anomalies });
      }
      if (b.action === "logs" || b.action === "audit") {
        let query = db.from("share_access_logs").select("id,link_id,event,section,result,created_at,actor_id,before_data,after_data");
        if (b.action === "logs") query = query.eq("link_id", String(b.id));
        else query = query.in("event", ["created","updated","revoked"]);
        const { data } = must(await query.order("created_at", { ascending: false }).limit(b.action === "audit" ? 500 : 200)) as any;
        const actorIds = [...new Set(data.map((x: any) => x.actor_id).filter(Boolean))];
        const profiles = actorIds.length ? (must(await db.from("profiles").select("id,nama").in("id", actorIds)) as any).data : [];
        const actorNames = new Map(profiles.map((x: any) => [x.id, x.nama]));
        return json({ ok: true, logs: data.map((x: any) => ({
          ...x, actor_name: x.actor_id ? actorNames.get(x.actor_id) || ("Admin " + String(x.actor_id).slice(0, 8)) : "",
        })) });
      }
      if (b.action === "revoke") {
        const id = String(b.id ?? "");
        const { data: old } = must(await db.from("share_links")
          .select("title,permissions,expires_at,is_active,revoked_at").eq("id", id).maybeSingle()) as any;
        if (!old) return fail("Link tidak ditemukan", 404);
        must(await db.from("share_links").update({
          is_active: false, revoked_at: now.toISOString(), updated_at: now.toISOString(),
        }).eq("id", id));
        const { data: updated } = must(await db.from("share_links")
          .select("title,permissions,expires_at,is_active,revoked_at").eq("id", id).single()) as any;
        await writeAudit(id, "revoked", auditSnapshot(old), auditSnapshot(updated));
        return json({ ok: true });
      }
      return fail("Aksi tidak dikenal", 400);
    } catch (e) {
      console.error(e);
      return fail("Terjadi kesalahan di server", 500);
    }
  }),
};
