# Perde Arası

İki kişinin birlikte film, dizi, kitap ve oyun takip ettiği web uygulaması.

- `app.js` arayüz ve bölüm/seri mantığı, `api.js` film ve dizi kaynakları, `sync.js` ortak liste (Firestore), `lists.js` hazır izleme sıraları
- `butce.js` Uygulamalar sekmesi ve ortak aylık bütçe
- Değişiklikten sonra `python3 build.py .` çalıştırılır: `index.html`, `surum.json`, `manifest.json` ve `sw.js` yeniden üretilir. Açık sayfalar yeni sürümü kendiliğinden alır.

Listeler ve bütçe bu depoda durmaz, Firestore’da tutulur.
