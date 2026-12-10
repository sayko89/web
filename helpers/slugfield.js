// ============================================================
// helpers/slugfield.js  →  SLUG ÜRETİCİ (hocanın slugfield.js dosyasının aynısı)
// ------------------------------------------------------------
// Kriter: "Slugify". Başlığı URL'de kullanılabilecek hale getirir:
//   "Kadıköy Hattında Müsilaj Artışı!"  →  "kadikoy-hattinda-musilaj-artisi"
//
// Neden? SEO uyumlu, okunabilir linkler:
//   Kötü:  /haber/17
//   İyi:   /haber/kadikoy-hattinda-musilaj-artisi
// Hoca slug'ı sadece KULLANICI tarafında istiyor (admin tarafında id kullanıyoruz).
//
// Kullananlar: controller/admin.js (haber), controller/gallery.js (hat),
//              controller/menu.js (menü), models/dummy-data.js
// ============================================================

const slugify = require("slugify");

const options = {
  replacement: "-", // boşluk yerine "-" koy
  remove: undefined,
  lower: true,      // hepsini küçük harf yap
  strict: true,     // ! ? , gibi özel karakterleri sil
  locale: "tr",     // ı→i, ş→s, ğ→g, ü→u, ö→o, ç→c dönüşümünü Türkçe kurallarla yap
  trim: true        // baştaki ve sondaki "-" işaretlerini sil
};

function slugField(str) {
  return slugify(str, options);
}

module.exports = slugField;
