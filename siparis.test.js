import test from "node:test";
import assert from "node:assert/strict";
import { siparisDenetle, DURUMLAR } from "./denetim.js";
import { siparisOlustur, durumGecisHatasi, iptalHatasi } from "./siparis.js";

const menu = () => [{ id: 1, ad: "Çay", fiyat: 30, stokta: true }, { id: 2, ad: "Kahve", fiyat: 75, stokta: true }];
const istek = () => ({ id: 900, masaNo: 12, toplam: 1, durum: "teslim-edildi", kalemler: [{ urunId: 1, adet: 2, birimFiyat: 1 }, { urunId: 2, adet: 1 }] });

test("fiyat ve durum istemciden değil sunucudan gelir", () => {
  const u = menu(), g = istek();
  assert.deepEqual(siparisDenetle(g, u), []);
  const s = siparisOlustur(3, g, u);
  assert.equal(s.id, 3); assert.equal(s.toplam, 135); assert.equal(s.durum, "hazirlaniyor");
  assert.deepEqual(s.kalemler[0], { urunId: 1, ad: "Çay", adet: 2, birimFiyat: 30, araToplam: 60 });
  assert.ok(Number.isFinite(Date.parse(s.olusturmaTarihi)));
});
test("ürün adı, fiyat ve silme eski siparişi değiştirmez", () => {
  const u = menu(); const s = siparisOlustur(1, istek(), u);
  u[0].ad = "Yeni çay"; u[0].fiyat = 500; u.splice(1, 1);
  assert.equal(s.toplam, 135); assert.equal(s.kalemler[0].ad, "Çay");
  assert.equal(s.kalemler[0].birimFiyat, 30); assert.equal(s.kalemler[1].ad, "Kahve");
});
test("sonradan tükenen ve silinen ürünler reddedilir, tüm kalem hataları döner", () => {
  const u = menu(); u[0].stokta = false; u.pop();
  const hatalar = siparisDenetle(istek(), u);
  assert.equal(hatalar.length, 2);
  assert.match(hatalar[0], /1. kalem:.*stokta yok/);
  assert.match(hatalar[1], /2. kalem:.*bulunamadı/);
});
for (const [i, mevcut] of DURUMLAR.entries()) {
  for (const istenen of [...DURUMLAR, "yanlis", undefined]) {
    test(`${mevcut} -> ${istenen}: yalnızca bir sonraki durum`, () => {
      assert.equal(durumGecisHatasi(mevcut, istenen) === null, i < DURUMLAR.length - 1 && istenen === DURUMLAR[i + 1]);
    });
  }
}
test("yalnızca hazırlanan sipariş iptal edilir", () => {
  for (const durum of DURUMLAR) assert.equal(iptalHatasi(durum) === null, durum === "hazirlaniyor");
});
test("bilinmeyen mevcut durum ileri geçişe izin vermez", () => {
  assert.ok(durumGecisHatasi("bilinmeyen", "hazirlaniyor"));
});
