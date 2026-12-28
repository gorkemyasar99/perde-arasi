# İkimiz

İki kişinin birlikte kullandığı web uygulaması: film, dizi, kitap ve oyun takibi, ortak bütçe, sağlık notları. Depo ve adres ilk adını (Perde Arası) taşımaya devam eder, çünkü ana ekrandaki simgeler ve davet linkleri o adrese bağlı.

- `app.js` arayüz ve bölüm/seri mantığı, `api.js` film ve dizi kaynakları, `sync.js` ortak liste (Firestore), `lists.js` hazır izleme sıraları
- `butce.js` Uygulamalar ekranı ve ortak bütçe, `saglik.js` sağlık bölümü
- `app.css` görünüm. Her uygulamanın bir oda rengi var (`data-oda`), sarı yalnızca basılacak şeylerde, turkuaz ve şeftali yalnızca kişileri göstermek için kullanılır
- Değişiklikten sonra `python3 build.py .` çalıştırılır: `index.html`, `surum.json`, `manifest.json` ve `sw.js` yeniden üretilir. Açık sayfalar yeni sürümü kendiliğinden alır.

Listeler ve bütçe bu depoda durmaz, Firestore’da tutulur.

Simgelerin bir kısmı [Lucide](https://lucide.dev), lisansı `LICENSE-lucide.txt` dosyasında.
