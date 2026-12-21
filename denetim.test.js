import test from "node:test";
import assert from "node:assert/strict";
import { urunDenetle, siparisDenetle } from "./denetim.js";
import { urunleriOku } from "./depo.js";
const urunler = await urunleriOku();
const siparis = { masaNo: 12, kalemler: [{ urunId: 1, adet: 1 }, { urunId: 2, adet: 1 }] };
test("geçerli ürün ve sipariş", () => {
  assert.deepEqual(urunDenetle(urunler[0]), []);
  assert.deepEqual(siparisDenetle(siparis, urunler), []);
});
for (const [alan, deger] of [["fiyat", 0], ["fiyat", "30"], ["fiyat", 2001], ["stokta", "true"], ["ad", " "], ["kategori", "yok"]]) {
  test(`geçersiz ürün: ${alan}=${deger}`, () => assert.ok(urunDenetle({ ...urunler[0], [alan]: deger }).length));
}
for (const [ad, veri] of [
  ["geçersiz masa", { ...siparis, masaNo: 31 }],
  ["boş sepet", { ...siparis, kalemler: [] }],
  ["stok yok", { ...siparis, kalemler: [{ urunId: 8, adet: 1 }] }],
  ["ürün yok", { ...siparis, kalemler: [{ urunId: 999, adet: 1 }] }],
  ["adet sınırı", { ...siparis, kalemler: [{ urunId: 1, adet: 11 }] }],
  ["tekrarlı ürün", { ...siparis, kalemler: [{ urunId: 1, adet: 1 }, { urunId: 1, adet: 1 }] }],
  ["null kalem", { ...siparis, kalemler: [null] }]
]) test(ad, () => assert.ok(siparisDenetle(veri, urunler).length));
