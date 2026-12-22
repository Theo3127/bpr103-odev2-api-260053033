// npm ci ve npm run test:http: yalnızca geçici kopyadaki JSON verilerini değiştirir.
import assert from "node:assert/strict";
import { mkdtemp, copyFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { once } from "node:events";
const kaynak = fileURLToPath(new URL("./", import.meta.url));
const dizin = await mkdtemp(join(tmpdir(), "kilic-api-"));
let sunucu;
try {
  for (const dosya of ["package.json", "server.js", "depo.js", "denetim.js", "filtre.js", "siparis.js", "urunler.json", "siparisler.json"]) {
    await copyFile(join(kaynak, dosya), join(dizin, dosya));
  }
  await symlink(join(kaynak, "node_modules"), join(dizin, "node_modules"), "junction");
  const port = process.env.TEST_PORT || "3187";
  sunucu = spawn(process.execPath, ["server.js"], { cwd: dizin, env: { ...process.env, PORT: port }, stdio: "inherit" });
  const base = "http://127.0.0.1:" + port;
  let hazir = false;
  for (let i = 0; i < 40; i++) {
    if (sunucu.exitCode !== null) throw new Error("API başlatılamadı. npm ci çalıştırın.");
    try { if ((await fetch(base)).ok) { hazir = true; break; } } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  assert.ok(hazir, "API başlamadı");
  async function istek(yol, kod, yontem = "GET", govde, origin) {
    const headers = {};
    if (govde !== undefined) headers["Content-Type"] = "application/json";
    if (origin) headers.Origin = origin;
    const res = await fetch(base + yol, { method: yontem, headers, body: govde === undefined ? undefined : JSON.stringify(govde) });
    assert.equal(res.status, kod, yontem + " " + yol);
    return { veri: res.status === 204 ? null : await res.json(), res };
  }
  const menu = (await istek("/api/urunler", 200)).veri;
  assert.equal(menu.length, 16);
  assert.deepEqual((await istek("/api/urunler?kategori=kahve&enFazlaFiyat=75", 200)).veri.map(u => u.fiyat), [30, 75]);
  await istek("/api/urunler?enFazlaFiyat=-1", 400);
  await istek("/api/urunler?enFazlaFiyat=20&enFazlaFiyat=50", 400);
  await istek("/api/urunler/999999", 404);
  assert.equal((await istek("/api/urunler", 200, "GET", undefined, "https://theo3127.github.io")).res.headers.get("access-control-allow-origin"), "https://theo3127.github.io");
  assert.equal((await istek("/api/urunler", 200, "GET", undefined, "https://example.org")).res.headers.get("access-control-allow-origin"), null);
  await istek("/api/urunler", 400, "POST", { ...menu[0], fiyat: -1 });
  const yeni = (await istek("/api/urunler", 201, "POST", { ...menu[0], ad: "Test ürünü" })).veri;
  await istek("/api/urunler/" + yeni.id, 200, "PUT", { ...yeni, fiyat: 35 });
  await istek("/api/urunler/" + yeni.id, 204, "DELETE");
  await istek("/api/siparisler", 400, "POST", { masaNo: 31, kalemler: [] });
  const s = (await istek("/api/siparisler", 201, "POST", { masaNo: 12, toplam: 1, kalemler: [{ urunId: 1, adet: 1 }, { urunId: 2, adet: 1 }] })).veri;
  assert.equal(s.toplam, 105);
  await istek("/api/siparisler/" + s.id, 200);
  await istek("/api/siparisler/" + s.id, 400, "PUT", { durum: "teslim-edildi" });
  await istek("/api/siparisler/" + s.id, 204, "DELETE");
  // Ürün değişiklikleri yalnızca geçici test dizininde kalır.
  const onceki = (await istek("/api/siparisler", 201, "POST", { masaNo: 7, kalemler: [{ urunId: 1, adet: 2 }] })).veri;
  await istek("/api/urunler/1", 200, "PUT", { ...menu[0], fiyat: 99, stokta: false });
  const red = (await istek("/api/siparisler", 400, "POST", { masaNo: 7, kalemler: [{ urunId: 1, adet: 1 }] })).veri;
  assert.match(red.ayrintilar[0], /stokta yok/);
  await istek("/api/urunler/1", 204, "DELETE");
  const kayit = (await istek("/api/siparisler/" + onceki.id, 200)).veri;
  assert.equal(kayit.toplam, onceki.toplam);
  assert.deepEqual(kayit.kalemler, onceki.kalemler);
  await istek("/api/siparisler/" + onceki.id, 400, "PUT", { durum: "teslim-edildi" });
  await istek("/api/siparisler/" + onceki.id, 200, "PUT", { durum: "hazir" });
  await istek("/api/siparisler/" + onceki.id, 400, "DELETE");
  await istek("/api/siparisler/" + onceki.id, 400, "PUT", { durum: "hazirlaniyor" });
  await istek("/api/siparisler/" + onceki.id, 200, "PUT", { durum: "teslim-edildi" });
  await istek("/api/siparisler/" + onceki.id, 400, "PUT", { durum: "hazir" });
  await istek("/api/siparisler/" + onceki.id, 400, "DELETE");
  await istek("/api/tanimsiz", 404);
  console.log("HTTP kontrolleri başarılı. Asıl JSON dosyaları değiştirilmedi.");
} finally {
  if (sunucu && sunucu.exitCode === null && sunucu.signalCode === null) {
    const durdu = once(sunucu, "exit"); sunucu.kill(); await durdu;
  }
  await rm(dizin, { recursive: true, force: true });
}
