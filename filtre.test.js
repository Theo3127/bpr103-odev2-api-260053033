import test from "node:test";
import assert from "node:assert/strict";
import { filtreHatasi, urunleriFiltrele } from "./filtre.js";
import { urunleriOku } from "./depo.js";
const urunler = await urunleriOku();

test("menüde 16 ürün var ve boş filtre hepsini döndürüyor", () => {
  assert.equal(urunleriFiltrele(urunler, {}).length, 16);
});
test("fiyat sınırı dahil, kategori ve stok aynı anda uygulanıyor", () => {
  const sonuc = urunleriFiltrele(urunler, { kategori: "kahve", stokta: "true", enFazlaFiyat: "75" });
  assert.deepEqual(sonuc.map(u => u.fiyat), [30, 75]);
});
test("sıfır fiyat filtresi boş sonuç döndürüyor", () => {
  assert.deepEqual(urunleriFiltrele(urunler, { enFazlaFiyat: "0" }), []);
});
test("Türkçe büyük küçük harf ve boşluklu arama", () => {
  assert.deepEqual(urunleriFiltrele(urunler, { ara: "  ÇAY  " }).map(u => u.ad), ["Çay"]);
});
test("vejetaryen ve stok filtreleri", () => {
  const sonuc = urunleriFiltrele(urunler, { vejetaryen: "true", stokta: "true" });
  assert.equal(sonuc.length, 12);
  assert.ok(sonuc.every(u => u.vejetaryen && u.stokta));
});
test("sıralama kaynak listeyi değiştirmiyor", () => {
  const once = JSON.stringify(urunler);
  const artan = urunleriFiltrele(urunler, { sirala: "fiyat-artan" });
  const azalan = urunleriFiltrele(urunler, { sirala: "fiyat-azalan" });
  assert.deepEqual(artan.map(u => u.fiyat), azalan.map(u => u.fiyat).reverse());
  assert.equal(JSON.stringify(urunler), once);
});
for (const fiyat of ["", "-5", "NaN", "Infinity", ["20", "50"]]) {
  test("hatalı fiyat reddediliyor: " + JSON.stringify(fiyat), () => {
    assert.ok(filtreHatasi({ enFazlaFiyat: fiyat }));
  });
}
test("geçerli birleşik filtre kabul ediliyor", () => {
  assert.equal(filtreHatasi({ kategori: "kahve", enFazlaFiyat: "75", stokta: "true", sirala: "fiyat-artan" }), null);
});
