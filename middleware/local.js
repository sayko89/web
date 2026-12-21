// ============================================================
// middleware/local.js  →  HER SAYFANIN İHTİYAÇ DUYDUĞU ORTAK VERİLER (hocanın local.js dosyası)
// ------------------------------------------------------------
// res.locals'a konan her değişken, o istekte render edilen TÜM EJS sayfalarından görülür.
// Böylece aynı veriyi her controller'da render'a tek tek göndermek zorunda kalmayız.
//
// Burada hazırlananlar:
//   fullname, role, isAuth → navbar'da "Merhaba ..." yazısı ve role göre menüler
//   menus                  → üst menü çubuğu (veritabanından, dinamik)
//   totalVisitors          → footer'daki ziyaretçi sayacı
//   onlineCount            → footer'daki online kullanıcı sayısı
//   currentPath            → menüde hangi sayfada olduğumuzu işaretlemek için
// ============================================================

const { Op } = require("sequelize");
const db = require("../data/db");
const Visitor = require("../models/visitor");
const Users = require("../models/users");
const userCategory = require("../models/usercategory");
const { getMenuTree } = require("../helpers/menuTree");

module.exports = async (req, res, next) => {
  try {
    // Oturumdaki rol girişte yazıldı. Admin o arada rolü değiştirmiş ya da hesabı silmiş olabilir
    // → her istekte veritabanından tazele, hesap yoksa girişi düşür.
    if (req.session.isAuth) {
      const user = await Users.findByPk(req.session.userid, {
        include: { model: userCategory, attributes: ["categoryname"] }
      });
      if (user) {
        req.session.fullname = user.name + " " + user.surname;
        req.session.role = user.usercategory.categoryname;
      } else {
        delete req.session.isAuth;
        delete req.session.userid;
        delete req.session.fullname;
        delete req.session.role;
      }
    }

    res.locals.isAuth = req.session.isAuth || false;
    res.locals.fullname = req.session.fullname;
    res.locals.userid = req.session.userid;  // giriş yapan kullanıcının id'si (ör. kendi rolünü değiştirememesi için)
    res.locals.role = req.session.role; // "Admin" | "Editör" | "Gözlemci" | undefined (ziyaretçi)
    // Rol bilgisi true/false olarak da her EJS'ye gider (hocanın sunumu: locals.js'te isAdmin, isModerator).
    // Editör bizim projede hocanın "Moderator" rolünün karşılığı.
    res.locals.isAdmin = req.session.role == "Admin";
    res.locals.isModerator = req.session.role == "Editör"; // hocanın Moderator rolünün bizdeki karşılığı
    res.locals.currentPath = req.path;

    res.locals.menus = await getMenuTree();

    // SELECT SUM(count) FROM visitors;  (tablo boşsa null döner, || 0 ile 0 yapıyoruz)
    res.locals.totalVisitors = (await Visitor.sum("count")) || 0;

    // Sessions tablosunu SequelizeStore oluşturur, modeline db.models.Session ile ulaşıyoruz.
    // SELECT COUNT(*) FROM Sessions WHERE updatedAt >= (şimdi - 5 dakika);
    const besDakikaOnce = new Date(Date.now() - 5 * 60 * 1000);
    res.locals.onlineCount = await db.models.Session.count({
      where: { updatedAt: { [Op.gte]: besDakikaOnce } }
    });

    next();
  } catch (err) {
    next(err);
  }
};
