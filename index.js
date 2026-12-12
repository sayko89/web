// ============================================================
// index.js  →  UYGULAMANIN GİRİŞ NOKTASI (hocanın index.js dosyasıyla aynı düzen)
// ------------------------------------------------------------
// "npm start" yazınca package.json'daki "nodemon index.js" çalışır → bu dosya açılır.
//
// Bir isteğin yolculuğu (yukarıdan aşağıya sırayla):
//   tarayıcı → static dosyalar → bodyParser → session → csrf → ziyaretçi sayacı → online
//            → ortak veriler (local) → ROUTER → CONTROLLER → MODEL (MySQL) → VIEW (EJS) → tarayıcı
//   hiçbir route eşleşmezse → 404 middleware'i
//   bir yerde hata olursa  → hata middleware'i
// Middleware'lerin SIRASI ÖNEMLİDİR: app.use ile hangi sırada eklendiyse o sırada çalışırlar.
//
// MİMARİ: MVC (Model - View - Controller)
//   Model      → models/      tablolar ve veriye erişim      (Sequelize)
//   View       → views/       kullanıcının gördüğü sayfalar  (EJS)
//   Controller → controller/  isteği işler, model'den veri alır, view'a gönderir
//   + routes/  → hangi adresin hangi controller fonksiyonuna gideceğini söyler
//
// SAVUNMA: "Şu sayfanın route'unu aç" sorusu için:
//   1) Adresin başına bak: /admin/... → routes/admin.js, /auth/... → routes/auth.js, diğerleri → routes/user.js
//   2) O dosyada adresin satırını bul → yanında hangi controller fonksiyonu yazıyor
//   3) Controller'da o fonksiyonun üstündeki "SAVUNMA" kutusu: route, render edilen view, CSRF token'ının yeri
// ============================================================

// ---------------- 1) PAKETLER VE DOSYALAR ----------------
const express = require("express");
const path = require("path");
const bodyParser = require("body-parser"); // formdan POST edilen yazıları req.body'ye koyar
const cookieParser = require("cookie-parser"); // tarayıcının gönderdiği cookie'leri req.cookies'e koyar (beni hatırla)
const csurf = require("csurf");            // CSRF koruması

const db = require("./data/db");
const configSession = require("./middleware/config_Session");
const visitorCounter = require("./middleware/visitor");
const onlineTracker = require("./middleware/online");
const locals = require("./middleware/local");

// Modeller (ilişkileri aşağıda kuracağız)
const userCategory = require("./models/usercategory");
const Users = require("./models/users");
const Anc = require("./models/anc");
const Menu = require("./models/menu");
const Line = require("./models/line");
const Photo = require("./models/photo");
require("./models/visitor"); // ilişkisi yok ama sync ile tablosu oluşsun diye yüklüyoruz
const dummyData = require("./models/dummy-data");

// Router'lar
const adminRouter = require("./routes/admin");
const userRouter = require("./routes/user");
const authRouter = require("./routes/auth");

const app = express();

// ---------------- 2) AYARLAR ----------------
// res.render("user/index") dediğimizde views/user/index.ejs dosyasını kullan
app.set("view engine", "ejs");

// public klasöründeki dosyalar (css, resimler) /static adresinden açılır:
//   public/images/fotogaleri/bogazda-sehir-hatti-vapuru.jpg → http://localhost:3000/static/images/fotogaleri/bogazda-sehir-hatti-vapuru.jpg
app.use("/static", express.static(path.join(__dirname, "public")));

// ---------------- 3) MIDDLEWARE'LER ----------------
// extended: true → iç içe nesneleri de çözebilir (hocanın açıklaması)
app.use(bodyParser.urlencoded({ extended: true }));

// Cookie'leri okur → req.cookies.email, req.cookies.password (beni hatırla, hocanın örneğindeki gibi)
app.use(cookieParser());

// Oturum: req.session'ı oluşturur. csurf ve isAuth buna ihtiyaç duyar → onlardan ÖNCE gelmeli.
app.use(configSession);

// CSRF: POST isteklerinde _csrf token'ını kontrol eder.
// NOT: Dosya yükleme formlarında (multipart) body, csurf çalıştığında henüz okunmamıştır.
// Bu yüzden o formlarda token'ı adresin sonuna ekliyoruz: action="...?_csrf=<%= csrfToken %>"
// (csurf token'ı req.body._csrf, req.query._csrf veya başlıklardan okuyabilir.)
app.use(csurf());
// Token'ı sayfaya koyan middleware/csrf.js ise index.js'te değil, routes dosyalarında
// sadece form içeren GET adreslerine eklenir (hocanın yöntemi): router.get("/add/anc", csrf, ...)

app.use(visitorCounter); // ziyaretçi sayacı (IP kontrollü, veritabanında)
app.use(onlineTracker);  // online kullanıcı işareti
app.use(locals);         // menüler, sayaçlar, giriş bilgisi → tüm sayfalara

// ---------------- 4) ROUTER'LAR ----------------
app.use("/admin", adminRouter); // /admin ile başlayan her istek → routes/admin.js
app.use("/auth", authRouter);   // /auth/login, /auth/register, /auth/signout → routes/auth.js
app.use("/", userRouter);       // geri kalan her şey → routes/user.js

// ---------------- 5) 404 MIDDLEWARE ----------------
// Yukarıdaki router'ların hiçbiri isteği karşılamadıysa buraya düşer.
// (Hocanın sunumundaki app.use("*", ...) ile aynı iş: hiçbir route eşleşmezse çalışır.)
app.use((req, res) => {
  res.status(404).render("error/404", {
    title: "Kaynağa Ulaşılamıyor",
    message: "Aradığınız sayfa bulunamadı."
  });
});

// ---------------- 6) HATA MIDDLEWARE'İ ----------------
// 4 parametre (err, req, res, next) olduğu için Express bunu HATA yakalayıcı olarak tanır.
// Controller'larda next(err) yazınca istek doğrudan buraya gelir.
app.use((err, req, res, next) => {
  console.log("Hatamız=", err); // hocanın index.js'indeki gibi hatayı terminale yaz
  // err.name / err.code ile hatanın türü ayırt edilir (hocanın sunumu: Error Handling)
  if (err.code === "EBADCSRFTOKEN") { // csurf: token yok ya da yanlış
    return res.status(403).render("error/403", {
      title: "Geçersiz Form",
      message: "Güvenlik doğrulaması (CSRF) başarısız oldu. Sayfayı yenileyip tekrar deneyin."
    });
  }
  if (err.code === "LIMIT_FILE_SIZE") { // multer: dosya 5 MB'tan büyük (helpers/upload.js → limits)
    return res.status(400).render("error/500", {
      title: "Dosya Çok Büyük",
      message: "Yüklenen resim en fazla 5 MB olabilir. Geri dönüp daha küçük bir dosya seçin.",
      err: err
    });
  }
  // Diğer bütün hatalar → 500 sayfası
  res.status(500).render("error/500", {
    title: "Bir Hata Oluştu",
    message: err.message || err, // next("mesaj") ile gelen yazı ya da Error nesnesinin mesajı
    err: err
  });
});

// ---------------- 7) TABLO İLİŞKİLERİ = SEQUELIZE ASSOCIATION (hocanın index.js'indeki gibi) ----------------
// hasMany   → "bir"  tarafı: bir rolün çok kullanıcısı var
// belongsTo → "çok"  tarafı: her kullanıcı bir role ait
// Sequelize "çok" tarafın tablosuna yabancı anahtar (foreign key) kolonu ekler.
// onDelete: "RESTRICT" → bağlı kaydı olan satır silinemez (ör. haberi olan kullanıcı)
// onUpdate: "RESTRICT" → bağlı kaydı olan satırın id'si değiştirilemez (hocanın projesindeki gibi)
//
// SAVUNMA - Foreign key seçenekleri (MySQL Workbench'te tabloyu açıp "Foreign Keys" sekmesinde görünür):
//   RESTRICT / NO ACTION → bağlı kayıt varsa silme/güncelleme REDDEDİLİR   (bizim seçimimiz)
//   CASCADE              → kullanıcı silinince onun haberleri de SİLİNİR (zincirleme)
//   SET NULL             → kullanıcı silinince haberlerin userId'si NULL olur (kolon allowNull olmalı)
// Neden RESTRICT? Bir kullanıcıyı silince yazdığı haberlerin ve fotoğrafların yanlışlıkla gitmemesi için.
//
// SAVUNMA: "Association'ı nerede kullandın?" → ilişki burada TANIMLANIR, controller'da
// "include" ile KULLANILIR. include = SQL'deki JOIN: iki tabloyu tek sorguda birleştirir.
//   controller/admin.js   → listAnc    : Anc.findAll({ include: Users })        → haberin yazarı
//   controller/admin.js   → listUser   : Users.findAll({ include: userCategory })→ kullanıcının rolü
//   controller/auth.js    → postLogin  : Users.findAll({ include: userCategory })→ girişte rol
//   controller/gallery.js → listLine   : Line.findAll({ include: Photo })        → hattaki foto sayısı
//   controller/gallery.js → listPhoto  : Photo.findAll({ include: [Line, Users] })
//   controller/user.js    → gallery    : Photo.findAll({ include: Line })        → fotonun hattı
//   helpers/menuTree.js   → getMenuTree: Menu.findAll({ include: { model: Menu, as: "children" } })
// EJS'te ilişkili veri nokta ile okunur: item.user.name, p.line.name, item.usercategory.categoryname

// Rol 1 — N Kullanıcı   → users.usercategoryId
userCategory.hasMany(Users, { foreignKey: { allowNull: false, defaultValue: 1 }, onDelete: "RESTRICT", onUpdate: "RESTRICT" });
Users.belongsTo(userCategory);

// Kullanıcı 1 — N Haber → ancs.userId
Users.hasMany(Anc, { foreignKey: { allowNull: false, defaultValue: 1 }, onDelete: "RESTRICT", onUpdate: "RESTRICT" });
Anc.belongsTo(Users);

// Hat 1 — N Fotoğraf    → photos.lineId
Line.hasMany(Photo, { foreignKey: { allowNull: false }, onDelete: "RESTRICT", onUpdate: "RESTRICT" });
Photo.belongsTo(Line);

// Kullanıcı 1 — N Fotoğraf → photos.userId
Users.hasMany(Photo, { foreignKey: { allowNull: false }, onDelete: "RESTRICT", onUpdate: "RESTRICT" });
Photo.belongsTo(Users);

// Menü 1 — N Alt Menü (tablo kendisiyle ilişkili) → menus.parentId
// Burada BİLEREK RESTRICT değil SET NULL: üst menü silinince alt menüler silinmez, ana menüye dönüşür
// (parentId boş olur). controller/menu.js → post_deleteMenu da silmeden önce aynı şeyi yapıyor.
Menu.hasMany(Menu, { as: "children", foreignKey: "parentId", onDelete: "SET NULL", onUpdate: "CASCADE" });
Menu.belongsTo(Menu, { as: "parent", foreignKey: "parentId" });

// ---------------- 8) VERİTABANINI HAZIRLA VE SUNUCUYU BAŞLAT ----------------
// await sadece async fonksiyon içinde kullanılabilir → kendini hemen çağıran async fonksiyon
(async () => {
  // Modellere bakarak tabloları oluşturur; model değiştiyse tabloyu günceller (alter).
  await db.sync({ alter: true });
  // await db.sync({ force: true }); // ← tüm tabloları silip baştan kurar (veriler gider!)

  await dummyData(); // tablolar boşsa ilk verileri ekle

  app.listen(3000, () => {
    console.log("Sunucu çalışıyor → http://localhost:3000");
  });
})();
