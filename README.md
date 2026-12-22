# BPR 103 Ödev 2 – Kafe Sipariş Sistemi

- Ders Kodu: BPR 103
- Ders Adı: Web Tasarımı ve Kodlama
- Dönem: 2026-2027 Güz
- Öğretim Elemanı: Öğr. Gör. Hüseyin Umut Yüksel
- Ödev No: 2
- Ödev Adı: Kafe Sipariş Sistemi
- Öğrenci Adı Soyadı: Oktay Kılıç
- Öğrenci No: 260053033
- Program: Bilgisayar Programcılığı
- GitHub Kullanıcı Adı: Theo3127
- GitHub Repo Linki: https://github.com/Theo3127/bpr103-odev2-api-260053033, https://github.com/Theo3127/bpr103-odev2-web-260053033
- Yayın Adresi (Ön Yüz): https://theo3127.github.io/bpr103-odev2-web-260053033/
- API Adresi: https://bpr103-odev2-api-260053033.onrender.com

## Kılıç Beach Café API

Node.js, Express, cors ve JSON dosyaları kullanır. `siparis.js` sipariş oluşturma, ileri durum geçişi ve iptal kurallarını test edilebilir fonksiyonlara ayırır. Önceki ödevdeki kafe adı ve mevcut olduğu görülen fiyatlar (çay 30 TL, Türk kahvesi 75 TL) korunmuştur.

### Yerel çalıştırma

```bash
npm install
npm run dev
```

Sunucu 3000 portunda açılır. Render, PORT ortam değişkenini kendisi belirleyebilir.

### Yollar

| Yöntem | Yol | Sorgu / gövde | Başarılı | Hatalı |
|---|---|---|---|---|
| GET | / | — | 200 | 500 |
| GET | /api/urunler | kategori, ara, vejetaryen, stokta, enFazlaFiyat, sirala | 200 | 400 |
| GET | /api/urunler/istatistik | — | 200 | 500 |
| GET | /api/urunler/:id | — | 200 | 400,404 |
| POST | /api/urunler | ad, kategori, fiyat, aciklama, vejetaryen, stokta | 201 | 400 |
| PUT | /api/urunler/:id | POST ile aynı tüm alanlar | 200 | 400,404 |
| DELETE | /api/urunler/:id | — | 204 | 400,404 |
| GET | /api/siparisler | durum | 200 | 400 |
| GET | /api/siparisler/:id | — | 200 | 400,404 |
| POST | /api/siparisler | masaNo, kalemler:[{urunId,adet}] | 201 | 400 |
| PUT | /api/siparisler/:id | {durum} | 200 | 400,404 |
| DELETE | /api/siparisler/:id | — | 204 | 400,404 |

Her yolun beklenmeyen hatası 500; tanımsız adres 404; bozuk JSON 400 döner.

### Tarayıcı konsolunda örnekler

Önce API'nin adresini açın. Aşağıdaki komutları aynı sekmenin konsolunda çalıştırın. Örnekler geçici ürün ve sipariş kayıtları oluşturur.

```js
const g = async (yol, method = "GET", govde) => {
  const ayar = {method};
  if (govde !== undefined) {
    ayar.headers = {"Content-Type":"application/json"};
    ayar.body = JSON.stringify(govde);
  }
  const r = await fetch(yol, ayar);
  const v = r.status === 204 ? null : await r.json();
  console.log(r.status, v);
  return v;
};
await g("/");
await g("/api/urunler?kategori=kahve&stokta=true&enFazlaFiyat=100&sirala=fiyat-artan");
await g("/api/urunler/istatistik");
await g("/api/urunler/1");
const u = {ad:"Deneme kahvesi", kategori:"kahve", fiyat:85, aciklama:"", vejetaryen:true, stokta:true};
const yeni = await g("/api/urunler","POST",u);
await g("/api/urunler/"+yeni.id,"PUT",{...u,fiyat:90});
await g("/api/urunler/"+yeni.id,"DELETE");
await g("/api/siparisler");
const s = await g("/api/siparisler","POST",{masaNo:12,kalemler:[{urunId:1,adet:2}],toplam:1});
await g("/api/siparisler/"+s.id);
await g("/api/siparisler/"+s.id,"PUT",{durum:"hazir"});
await g("/api/siparisler?durum=hazir");
const iptal = await g("/api/siparisler","POST",{masaNo:5,kalemler:[{urunId:1,adet:1}]});
await g("/api/siparisler/"+iptal.id,"DELETE");
await g("/api/urunler","POST",{...u,fiyat:"85",ad:"x"});
await g("/api/urunler/999999");
await g("/api/siparisler/"+s.id,"PUT",{durum:"hazirlaniyor"});
await g("/api/tanimsiz");
```

### Testler

```bash
npm test
npm run test:http
```

`npm test` denetim, menü filtreleri ve sipariş kuralları için Node.js birim testlerini çalıştırır. `npm run test:http` ise kaynak JSON dosyalarını değiştirmeden geçici kopyada gerçek HTTP istekleriyle CORS, ürün CRUD, stok değişimi, saklanan sipariş fiyatı ve durum geçişlerini sınar. HTTP testleri için önce `npm ci` gerekir.

22.12.2026 tarihinde 46 birim testi ve geçici verilerle HTTP kontrolleri yerelde başarıyla tamamlandı.


### Yayın ve sınırlar

Render'da Node web service, build: `npm ci`, start: `npm start`, sağlık kontrolü: `/`. CORS yalnızca localhost:5173 ve theo3127.github.io kökenleri için izin başlığı ekler. JSON dosyaları ücretsiz Render servisinin geçici dosya sisteminde kalıcı garantili değildir; yeniden başlatma/yayın sırasında sıfırlanabilir. Yönetim sekmesinde kimlik doğrulama ödev kapsamı dışında olduğundan bu API gerçek kafe kullanımı için güvenli değildir.

**Yapay zekâ kullanımı:** ChatGPT kod geliştirme ve yerel testlerde kullanıldı. Öğrenci kodu anlamalı, kendi katkısını eklemeli ve raporunu doğrulamalıdır.


### Yerel fetch ekran görüntüleri

- [Okuma yolları](ekran-goruntuleri/01-okuma.png)
- [Ürün yazma yolları](ekran-goruntuleri/02-urun-yazma.png)
- [400 ve 404 cevapları](ekran-goruntuleri/03-hatali-istekler.png)
- [Sipariş ve durum geçişi](ekran-goruntuleri/04-siparis-ve-gecis.png)
