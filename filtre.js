import { KATEGORILER } from "./denetim.js";

export function filtreHatasi({ kategori, ara, vejetaryen, stokta, enFazlaFiyat, sirala }) {
  if (kategori !== undefined && !KATEGORILER.includes(kategori)) return "Geçersiz kategori.";
  if (ara !== undefined && typeof ara !== "string") return "Geçersiz arama.";
  if (vejetaryen !== undefined && vejetaryen !== "true") return "Vejetaryen filtresi true olmalı.";
  if (stokta !== undefined && stokta !== "true") return "Stok filtresi true olmalı.";
  if (enFazlaFiyat !== undefined && (typeof enFazlaFiyat !== "string" ||
      enFazlaFiyat.trim() === "" || !Number.isFinite(Number(enFazlaFiyat)) || Number(enFazlaFiyat) < 0))
    return "En fazla fiyat sıfır veya pozitif bir sayı olmalı.";
  if (sirala !== undefined && !["fiyat-artan", "fiyat-azalan"].includes(sirala)) return "Geçersiz sıralama.";
  return null;
}

export function urunleriFiltrele(urunler, { kategori, ara, vejetaryen, stokta, enFazlaFiyat, sirala }) {
  let sonuc = [...urunler];
  if (kategori) sonuc = sonuc.filter(u => u.kategori === kategori);
  if (ara) {
    const metin = ara.trim().toLocaleLowerCase("tr");
    sonuc = sonuc.filter(u => (u.ad + " " + u.aciklama).toLocaleLowerCase("tr").includes(metin));
  }
  if (vejetaryen) sonuc = sonuc.filter(u => u.vejetaryen);
  if (stokta) sonuc = sonuc.filter(u => u.stokta);
  if (enFazlaFiyat !== undefined) sonuc = sonuc.filter(u => u.fiyat <= Number(enFazlaFiyat));
  if (sirala) sonuc.sort((a, b) => sirala === "fiyat-artan" ? a.fiyat - b.fiyat : b.fiyat - a.fiyat);
  return sonuc;
}
