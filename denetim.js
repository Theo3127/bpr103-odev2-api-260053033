export const KATEGORILER = ["kahve", "soguk-icecek", "tatli", "atistirmalik"];
export const DURUMLAR = ["hazirlaniyor", "hazir", "teslim-edildi"];

export function urunDenetle(govde = {}) {
  govde = govde || {};
  const hatalar = [];
  if (typeof govde.ad !== "string" || govde.ad.trim().length < 2 || govde.ad.trim().length > 40)
    hatalar.push("Ürün adı 2 ile 40 karakter arasında olmalı.");
  if (!KATEGORILER.includes(govde.kategori))
    hatalar.push("Geçerli bir kategori seçilmeli.");
  if (!Number.isInteger(govde.fiyat) || govde.fiyat < 1 || govde.fiyat > 2000)
    hatalar.push("Fiyat 1 ile 2000 arasında bir tam sayı olmalı.");
  if (typeof govde.aciklama !== "string" || govde.aciklama.length > 200)
    hatalar.push("Açıklama metin olmalı ve 200 karakteri geçmemeli.");
  if (typeof govde.vejetaryen !== "boolean")
    hatalar.push("Vejetaryen bilgisi doğru veya yanlış olmalı.");
  if (typeof govde.stokta !== "boolean")
    hatalar.push("Stok bilgisi doğru veya yanlış olmalı.");
  return hatalar;
}

export function siparisDenetle(govde = {}, urunler) {
  govde = govde || {};
  const hatalar = [];
  if (!Number.isInteger(govde.masaNo) || govde.masaNo < 1 || govde.masaNo > 30)
    hatalar.push("Masa numarası 1 ile 30 arasında bir tam sayı olmalı.");
  if (!Array.isArray(govde.kalemler) || govde.kalemler.length === 0) {
    hatalar.push("Sipariş en az bir ürün içermeli.");
    return hatalar;
  }
  const gorulenler = new Set();
  govde.kalemler.forEach((kalem, i) => {
    const sira = (i + 1) + ". kalem: ";
    if (!kalem || typeof kalem !== "object" || Array.isArray(kalem)) {
      hatalar.push(sira + "Geçerli bir kalem gönderilmeli.");
      return;
    }
    const urun = urunler.find(u => u.id === kalem.urunId);
    if (!urun) hatalar.push(sira + "Ürün bulunamadı.");
    else if (!urun.stokta) hatalar.push(sira + "Bu ürün şu an stokta yok.");
    if (gorulenler.has(kalem.urunId)) hatalar.push(sira + "Aynı ürün birden fazla kalemde olamaz.");
    gorulenler.add(kalem.urunId);
    if (!Number.isInteger(kalem.adet) || kalem.adet < 1 || kalem.adet > 10)
      hatalar.push(sira + "Adet 1 ile 10 arasında bir tam sayı olmalı.");
  });
  return hatalar;
}
