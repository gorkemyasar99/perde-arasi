# İkimiz

İki kişinin birlikte kullandığı web uygulaması: film, dizi, kitap ve oyun takibi, ortak bütçe, sağlık notları, ortak alışveriş listesi. Depo ve adres ilk adını (Perde Arası) taşımaya devam eder, çünkü ana ekrandaki simgeler ve davet linkleri o adrese bağlı.

- `app.js` arayüz ve bölüm/seri mantığı, `api.js` film ve dizi kaynakları, `sync.js` ortak liste (Firestore), `lists.js` hazır izleme sıraları
- `butce.js` Uygulamalar ekranı ve ortak bütçe, `saglik.js` sağlık bölümü
- `alisveris.js` Alınacaklar: ortak liste ve öneriler. `reyon.js` onun sözlüğü: ürünlerin reyonu, mevsimler, "iki kilo domates" gibi sözlerin okunması
- `app.css` görünüm. Her uygulamanın bir oda rengi var (`data-oda`), sarı yalnızca basılacak şeylerde, turkuaz ve şeftali yalnızca kişileri göstermek için kullanılır
- Değişiklikten sonra `python3 build.py .` çalıştırılır: `index.html`, `surum.json`, `manifest.json` ve `sw.js` yeniden üretilir. Açık sayfalar yeni sürümü kendiliğinden alır.

Listeler ve bütçe bu depoda durmaz, Firestore’da tutulur.

Ürün önerileri [Open Food Facts](https://tr.openfoodfacts.org) verisidir (ODbL, görseller CC BY-SA).

Simgelerin bir kısmı [Lucide](https://lucide.dev), lisansı `LICENSE-lucide.txt` dosyasında.
