import { readFile, writeFile, rename } from "node:fs/promises";

async function oku(dosya) {
  return JSON.parse(await readFile(new URL(dosya, import.meta.url), "utf8"));
}
async function yaz(dosya, veri) {
  const gecici = new URL(dosya + ".tmp", import.meta.url);
  await writeFile(gecici, JSON.stringify(veri, null, 2) + "\n");
  await rename(gecici, new URL(dosya, import.meta.url));
}
export const urunleriOku = () => oku("urunler.json");
export const urunleriYaz = veri => yaz("urunler.json", veri);
export const siparisleriOku = () => oku("siparisler.json");
export const siparisleriYaz = veri => yaz("siparisler.json", veri);
