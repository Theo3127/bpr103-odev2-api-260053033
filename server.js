import express from "express";
import cors from "cors";
import { urunleriOku, urunleriYaz, siparisleriOku, siparisleriYaz } from "./depo.js";
import { KATEGORILER, DURUMLAR, urunDenetle, siparisDenetle } from "./denetim.js";

import { filtreHatasi, urunleriFiltrele } from "./filtre.js";

const app = express();
app.use(cors({ origin: ["https://theo3127.github.io", "http://localhost:5173"] }));
app.use(express.json());
const hata = (res, kod, mesaj) => res.status(kod).json({ hata: mesaj });
const denetimHatasi = (res, ayrintilar) =>
  res.status(400).json({ hata: "Gönderilen bilgiler geçersiz.", ayrintilar });
const yeniId = liste => Math.max(0, ...liste.map(kayit => kayit.id)) + 1;

function idBul(req, res, liste) {
  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || !Number.isSafeInteger(id) || id < 1) {
    hata(res, 400, "Geçerli bir sayı olan id gönderilmeli.");
    return null;
  }
  const kayit = liste.find(k => k.id === id);
  if (!kayit) hata(res, 404, "Kayıt bulunamadı.");
  return kayit;
}

app.get("/", (req, res) => res.json({
  ad: "Kılıç Beach Café API",
  yollar: ["GET /api/urunler", "GET /api/urunler/istatistik", "GET /api/urunler/:id",
    "POST /api/urunler", "PUT /api/urunler/:id", "DELETE /api/urunler/:id",
    "GET /api/siparisler", "GET /api/siparisler/:id", "POST /api/siparisler",
    "PUT /api/siparisler/:id", "DELETE /api/siparisler/:id"]
}));

app.get("/api/urunler", async (req, res) => {
  const mesaj = filtreHatasi(req.query);
  if (mesaj) return hata(res, 400, mesaj);
  res.json(urunleriFiltrele(await urunleriOku(), req.query));
});

app.get("/api/urunler/istatistik", async (req, res) => {
  const urunler = await urunleriOku();
  const kategoriler = {};
  for (const kategori of KATEGORILER) kategoriler[kategori] = 0;
  for (const urun of urunler) kategoriler[urun.kategori]++;
  res.json({
    urunSayisi: urunler.length,
    ortalamaFiyat: urunler.length ? Math.round(urunler.reduce((t, u) => t + u.fiyat, 0) / urunler.length) : 0,
    stoktaOlmayan: urunler.filter(u => !u.stokta).length,
    kategoriler
  });
});

app.get("/api/urunler/:id", async (req, res) => {
  const urun = idBul(req, res, await urunleriOku());
  if (urun) res.json(urun);
});

function urunOlustur(id, govde) {
  const { ad, kategori, fiyat, aciklama, vejetaryen, stokta } = govde;
  return { id, ad: ad.trim(), kategori, fiyat, aciklama, vejetaryen, stokta };
}

// Aynı anda gelen yazma işlemlerinin birbirinin verisini ezmesini önler.
let yazmaSirasi = Promise.resolve();
function siraliYaz(islem) {
  return (req, res, next) => {
    const sonuc = yazmaSirasi.then(() => islem(req, res));
    yazmaSirasi = sonuc.catch(() => {});
    return sonuc.catch(next);
  };
}

app.post("/api/urunler", siraliYaz(async (req, res) => {
  const { body: govde = {} } = req;
  const hatalar = urunDenetle(govde);
  if (hatalar.length) return denetimHatasi(res, hatalar);
  const liste = await urunleriOku();
  const urun = urunOlustur(yeniId(liste), govde);
  await urunleriYaz([...liste, urun]);
  res.status(201).json(urun);
}));

app.put("/api/urunler/:id", siraliYaz(async (req, res) => {
  const liste = await urunleriOku();
  const eski = idBul(req, res, liste);
  if (!eski) return;
  const { body: govde = {} } = req;
  const hatalar = urunDenetle(govde);
  if (hatalar.length) return denetimHatasi(res, hatalar);
  const urun = urunOlustur(eski.id, govde);
  await urunleriYaz(liste.map(u => u.id === eski.id ? urun : u));
  res.json(urun);
}));

app.delete("/api/urunler/:id", siraliYaz(async (req, res) => {
  const liste = await urunleriOku();
  const urun = idBul(req, res, liste);
  if (!urun) return;
  await urunleriYaz(liste.filter(u => u.id !== urun.id));
  res.status(204).end();
}));

app.get("/api/siparisler", async (req, res) => {
  const { durum } = req.query;
  if (durum !== undefined && !DURUMLAR.includes(durum))
    return hata(res, 400, "Geçersiz sipariş durumu.");
  let liste = [...await siparisleriOku()];
  if (durum) liste = liste.filter(s => s.durum === durum);
  res.json(liste.sort((a, b) => b.id - a.id));
});

app.get("/api/siparisler/:id", async (req, res) => {
  const siparis = idBul(req, res, await siparisleriOku());
  if (siparis) res.json(siparis);
});

app.post("/api/siparisler", siraliYaz(async (req, res) => {
  const { body: govde = {} } = req;
  const urunler = await urunleriOku();
  const hatalar = siparisDenetle(govde, urunler);
  if (hatalar.length) return denetimHatasi(res, hatalar);
  const liste = await siparisleriOku();
  const kalemler = govde.kalemler.map(kalem => {
    const urun = urunler.find(u => u.id === kalem.urunId);
    return { urunId: urun.id, ad: urun.ad, adet: kalem.adet, birimFiyat: urun.fiyat,
      araToplam: urun.fiyat * kalem.adet };
  });
  const siparis = {
    id: yeniId(liste), masaNo: govde.masaNo, kalemler,
    toplam: kalemler.reduce((t, k) => t + k.araToplam, 0),
    durum: "hazirlaniyor", olusturmaTarihi: new Date().toISOString()
  };
  await siparisleriYaz([...liste, siparis]);
  res.status(201).json(siparis);
}));

app.put("/api/siparisler/:id", siraliYaz(async (req, res) => {
  const liste = await siparisleriOku();
  const siparis = idBul(req, res, liste);
  if (!siparis) return;
  const { body: govde = {} } = req;
  const sonraki = DURUMLAR[DURUMLAR.indexOf(siparis.durum) + 1];
  if (!sonraki) return hata(res, 400, "Teslim edilmiş bir sipariş değiştirilemez.");
  if (govde?.durum !== sonraki) return hata(res, 400, "Sipariş yalnızca bir sonraki duruma geçebilir.");
  const guncel = { ...siparis, durum: sonraki };
  await siparisleriYaz(liste.map(s => s.id === siparis.id ? guncel : s));
  res.json(guncel);
}));

app.delete("/api/siparisler/:id", siraliYaz(async (req, res) => {
  const liste = await siparisleriOku();
  const siparis = idBul(req, res, liste);
  if (!siparis) return;
  if (siparis.durum !== "hazirlaniyor") return hata(res, 400, "Hazırlanmış bir sipariş iptal edilemez.");
  await siparisleriYaz(liste.filter(s => s.id !== siparis.id));
  res.status(204).end();
}));

app.use((req, res) => hata(res, 404, "Adres bulunamadı."));
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return hata(res, 400, "Geçersiz JSON gövdesi.");
  console.error(err);
  hata(res, 500, "Beklenmeyen bir sunucu hatası oluştu.");
});
const port = process.env.PORT || 3000;
app.listen(port, () => console.log("Kılıç Beach Café API: " + port));
