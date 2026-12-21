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

// ------------------------------------------------------------
// AYNI SLUG OLMASIN (hocanın sunumu: "aynı isimde birden fazla başlık eklenirse url bilgileri aynı olacaktır.
// Bu nedenle url düzeltilebilmeli ya da eklenirken aynı url veritabanında var mı kontrol edilmeli.")
// uniqueSlug(Model, "kadikoy-hatti", haricId):
//   "kadikoy-hatti" boşsa onu, doluysa "kadikoy-hatti-2", "kadikoy-hatti-3"... döndürür.
//   haricId: düzenlenen kaydın kendi id'si (kendi slug'ıyla çakışmış sayılmasın diye).
async function uniqueSlug(Model, slug, haricId) {
  if (slug == "") slug = "icerik"; // başlık sadece sembolse ("!!!") slug boş kalır, /haber/ adresi açılmazdı
  let aday = slug;
  let sayac = 2;
  while (true) {
    const ayni = await Model.findAll({ where: { url: aday }, raw: true });
    if (ayni.length == 0 || (ayni.length == 1 && ayni[0].id == haricId)) return aday;
    aday = slug + "-" + sayac;
    sayac++;
  }
}

module.exports = slugField;
module.exports.uniqueSlug = uniqueSlug;
