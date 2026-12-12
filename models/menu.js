// ============================================================
// models/menu.js  →  MENÜLER TABLOSU (YENİ - hocanın projesinde yok)
// ------------------------------------------------------------
// Kriter: "Site Map" → hoca DİNAMİK site haritası istiyor:
//   "Admin panelden yeni menü eklediğimde site haritasına kendiliğinden eklensin,
//    elle yazılmasın, veritabanından çekilsin."
//
// Bu yüzden menüler koda yazılmaz, bu tabloda durur. Aynı tablodan iki şey üretilir:
//   1) Üstteki menü çubuğu (views/partials/navbar.ejs)
//   2) Site haritası ağacı (/site-haritasi) ve /sitemap.xml
//
// AĞAÇ YAPISI: parentId kolonu.
//   parentId = null  → ana menü (en üst seviye)
//   parentId = 3     → id'si 3 olan menünün alt menüsü
// İlişki index.js'te: Menu.hasMany(Menu, { as: "children", foreignKey: "parentId" })
//   (Bir tablonun kendisiyle ilişki kurmasına "self-referencing" denir.)
//
// İki tür menü var:
//   link dolu  → sabit bir sayfaya gider (ör. "/haberler", "/galeri")
//   link boş   → admin'in yazdığı içerik sayfasıdır, adresi /sayfa/<slug> olur
// ============================================================

const { DataTypes } = require("sequelize");
const db = require("../data/db");

const Menu = db.define("menu", {
  // validate: kayıt veritabanına gitmeden önce Sequelize kontrol eder (hocanın sunumu: Model Validations)
  title: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: { msg: "Menü adı boş olamaz." } } },
  url: { type: DataTypes.STRING(150), allowNull: false },    // slug (ör. "hakkimizda")
  link: {
    type: DataTypes.STRING(150),
    allowNull: true, // sabit adres (ör. "/haberler"), boş olabilir
    validate: {
      // ÖZEL (custom) doğrulama fonksiyonu (hocanın sunumu: Custom Validations):
      // kural bozulursa throw → Sequelize bunu SequelizeValidationError'a çevirir
      siteIciLink(value) {
        if (value && !value.startsWith("/")) throw new Error("Sabit link / ile başlamalı (ör. /galeri).");
      }
    }
  },
  content: { type: DataTypes.TEXT, allowNull: true },        // içerik sayfasının metni
  sort: { type: DataTypes.INTEGER, defaultValue: 0 },        // menüdeki sırası (küçük olan önce)
  isactive: { type: DataTypes.BOOLEAN, defaultValue: true }
  // parentId kolonu ilişkiden gelir (index.js)
}, { timestamps: true });

module.exports = Menu;
