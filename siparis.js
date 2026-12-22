import { DURUMLAR } from "./denetim.js";

// Sipariş kalemleri ürünün o andaki adı ve fiyatının bağımsız bir kopyasıdır.
// Bu fonksiyonu yalnızca siparisDenetle başarılı olduktan sonra çağırın.
export function siparisOlustur(id, govde, urunler) {
  const kalemler = govde.kalemler.map(kalem => {
    const urun = urunler.find(u => u.id === kalem.urunId);
    return { urunId: urun.id, ad: urun.ad, adet: kalem.adet, birimFiyat: urun.fiyat,
      araToplam: urun.fiyat * kalem.adet };
  });
  return { id, masaNo: govde.masaNo, kalemler,
    toplam: kalemler.reduce((t, k) => t + k.araToplam, 0),
    durum: "hazirlaniyor", olusturmaTarihi: new Date().toISOString() };
}

export function durumGecisHatasi(mevcut, istenen) {
  const indeks = DURUMLAR.indexOf(mevcut);
  if (indeks < 0) return "Geçersiz mevcut sipariş durumu.";
  const sonraki = DURUMLAR[indeks + 1];
  if (!sonraki) return "Teslim edilmiş bir sipariş değiştirilemez.";
  if (istenen !== sonraki) return "Sipariş yalnızca bir sonraki duruma geçebilir.";
  return null;
}

export function iptalHatasi(durum) {
  return durum === "hazirlaniyor" ? null : "Hazırlanmış bir sipariş iptal edilemez.";
}
