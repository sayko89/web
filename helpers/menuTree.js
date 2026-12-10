// ============================================================
// helpers/menuTree.js  →  MENÜLERİ AĞAÇ HALİNE GETİRİR (YENİ)
// ------------------------------------------------------------
// Veritabanındaki menus tablosu DÜZ bir listedir:
//   id 1 Ana Sayfa  parentId null
//   id 4 Hakkımızda parentId null
//   id 5 Amacımız   parentId 4
// Bu fonksiyon onu İÇ İÇE yapıya çevirir:
//   [ {Ana Sayfa, children: []}, {Hakkımızda, children: [ {Amacımız} ]} ]
//
// Kullananlar:
//   middleware/local.js   → üst menü çubuğu (navbar)
//   controller/user.js    → site haritası ve sitemap.xml
// Admin yeni menü eklediğinde ikisi de kendiliğinden güncellenir (DİNAMİK site haritası).
// ============================================================

const Menu = require("../models/menu");

// Bir menünün tarayıcıda açılacağı adres
function menuHref(menu) {
  return menu.link ? menu.link : "/sayfa/" + menu.url;
}

async function getMenuTree() {
  // Sadece aktif ve ana (parentId null) menüleri, alt menüleriyle birlikte getir.
  // include → ilişkili tabloyu da getir (SQL'deki JOIN). "children" adı index.js'teki ilişkiden gelir.
  const menus = await Menu.findAll({
    where: { parentId: null, isactive: true },
    include: { model: Menu, as: "children", where: { isactive: true }, required: false },
    order: [["sort", "ASC"], [{ model: Menu, as: "children" }, "sort", "ASC"]]
  });

  // Sequelize nesnelerini sade objelere çevir ve her birine href ekle
  return menus.map(m => ({
    id: m.id,
    title: m.title,
    href: menuHref(m),
    link: m.link,
    children: m.children.map(c => ({ id: c.id, title: c.title, href: menuHref(c), link: c.link }))
  }));
}

module.exports = { getMenuTree, menuHref };
