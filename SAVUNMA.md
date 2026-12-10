# Savunma Rehberi

Hoca bir sayfa açıp "route'unu aç, token nerede gönderiliyor, nerede render ediliyor, controller'ı nerede?"
diye soruyor. Sorduğu yeri **dosya adı ve fonksiyon adıyla** gösterip temellendirerek anlatırsan başka soru sormuyor.
Bu rehber her soru tipine aynı 4 adımlı cevabı verir.

---

## 1. Her sayfada aynı 4 adım: ROUTE → CONTROLLER → VIEW → TOKEN

Örnek: **"Haber ekleme sayfasını anlat."**

| Adım | Cevap | Nerede gösterilir |
|---|---|---|
| 1. Route | Adres `/admin` ile başlıyor, index.js'te `app.use("/admin", adminRouter)` var, yani `routes/admin.js` dosyasına gider. Orada `router.get("/add/anc", adminController.get_addAnc)` satırı var. | `index.js` → 4) ROUTER'LAR, `routes/admin.js` |
| 2. Controller | `controller/admin.js` içindeki `get_addAnc` fonksiyonu çalışır. | Fonksiyonun üstünde **SAVUNMA** kutusu |
| 3. Render | `res.render("admin/add-anc", {...})` → `views/admin/add-anc.ejs` dosyası HTML'e çevrilip tarayıcıya gider. | aynı fonksiyon |
| 4. Token | `middleware/csrf.js` token'ı `res.locals.csrfToken`'a koyar; formda `<input type="hidden" name="_csrf">` olarak durur. Form gönderilince `POST /admin/add/anc` → csurf token'ı kontrol eder → `post_addAnc` çalışır → `Anc.create()` → `res.redirect`. | `views/admin/add-anc.ejs`, `middleware/csrf.js` |

**Kısa yol:** Her controller fonksiyonunun üstünde şu kutu var, savunmada doğrudan onu aç:

```js
// ┌ SAVUNMA: post_addAnc
// │ Route     : POST /admin/add/anc   (routes/admin.js)
// │ Sonuç     : redirect → /admin/list/anc
// └ CSRF token: csurf (index.js) req.body._csrf'yi kontrol eder, geçerse bu fonksiyon çalışır
```

Her route dosyasının başında da **ADRES HARİTASI** var: tarayıcıdaki adres → controller fonksiyonu.

---

## 2. Sayfa izleme tablosu

| Sayfa | Route dosyası | Controller | View | CSRF |
|---|---|---|---|---|
| `/` ana sayfa | routes/user.js | user.js → homePage | user/index.ejs | form yok |
| `/haberler` | routes/user.js | user.js → newsList | user/news-list.ejs | form yok |
| `/haber/:slug` | routes/user.js | user.js → newsDetail | user/news-detail.ejs | form yok |
| `/galeri`, `/galeri/:slug` | routes/user.js | user.js → gallery | user/gallery.ejs | form yok |
| `/site-haritasi` | routes/user.js | user.js → sitemap | user/sitemap.ejs | form yok |
| `/sitemap.xml` | routes/user.js | user.js → sitemapXml | sitemap-xml.ejs | form yok |
| `/gozlem/yukle` | routes/user.js (isAuth, isObserver, upload) | user.js → get_upload / post_upload | user/observer-upload.ejs | adreste `?_csrf=` |
| `/auth/login` | routes/auth.js | auth.js → getLogin / postLogin | auth/login.ejs | gizli input |
| `/admin` | routes/admin.js (isAuth, isAdmin) | admin.js → homePage | admin/index.ejs | form yok |
| `/admin/add/anc` | routes/admin.js | admin.js → get_addAnc / post_addAnc | admin/add-anc.ejs | gizli input |
| `/admin/edit/anc/:id` | routes/admin.js | admin.js → get_editAnc / post_editAnc | admin/edit-anc.ejs | gizli input |
| `/admin/add/photo` | routes/admin.js (+ upload.single) | gallery.js → get_addPhoto / post_addPhoto | admin/add-photo.ejs | adreste `?_csrf=` |
| `/admin/add/menu` | routes/admin.js | menu.js → get_addMenu / post_addMenu | admin/add-menu.ejs | gizli input |
| `/admin/add/user` | routes/admin.js | admin.js → get_addUser / post_addUser | admin/add-user.ejs | gizli input |
| olmayan adres | — | index.js → 404 middleware'i | error.ejs | — |

---

## 3. MVC — "Mimarin ne?"

> Projede MVC kullandım. **Model** `models/` klasöründe; her dosya Sequelize ile bir MySQL tablosunu tanımlıyor.
> **View** `views/` klasöründe; EJS sayfaları. **Controller** `controller/` klasöründe; isteği alıp modelden veri
> çekiyor ve view'a gönderiyor. Hangi adresin hangi controller'a gideceğini **routes/** belirliyor,
> hepsini **index.js** birbirine bağlıyor.

---

## 4. Sequelize Association — "İlişkileri nasıl kurdun?"

İlişkiler **index.js → 7) TABLO İLİŞKİLERİ** bölümünde tanımlı:

| İlişki | Kod | Oluşan kolon |
|---|---|---|
| Rol 1–N Kullanıcı | `userCategory.hasMany(Users)` / `Users.belongsTo(userCategory)` | users.usercategoryId |
| Kullanıcı 1–N Haber | `Users.hasMany(Anc)` / `Anc.belongsTo(Users)` | ancs.userId |
| Hat 1–N Fotoğraf | `Line.hasMany(Photo)` / `Photo.belongsTo(Line)` | photos.lineId |
| Kullanıcı 1–N Fotoğraf | `Users.hasMany(Photo)` / `Photo.belongsTo(Users)` | photos.userId |
| Menü 1–N Alt menü | `Menu.hasMany(Menu, { as: "children", foreignKey: "parentId" })` | menus.parentId |

- **hasMany** "bir" tarafına, **belongsTo** "çok" tarafına yazılır. Yabancı anahtar "çok" tarafın tablosuna eklenir.
- **Kullanımı:** controller'da `include` ile → SQL'deki JOIN. Örnek: `Anc.findAll({ include: Users })` haberleri
  yazarlarıyla birlikte getirir, view'da `item.user.name` ile okunur.
- **onDelete: "RESTRICT"**: haberi olan kullanıcı silinemez, fotoğrafı olan hat silinemez (denenirse hata sayfası çıkar).
- **Menü ilişkisi kendi kendine (self-referencing):** dinamik site haritasının ağaç yapısını bu sağlıyor.

---

## 5. Kriter soruları — kısa cevaplar

**Ziyaretçi sayacı nasıl çalışıyor?**
`middleware/visitor.js` her istekte çalışıyor. IP'yi `visitors` tablosunda arıyor. Yoksa ekliyor; varsa ve son
sayıldığı andan beri 3 saatten fazla geçtiyse `count`'u 1 artırıyor. 3 saat içindeki yenilemeler sayılmıyor.
Toplam: `Visitor.sum("count")` (middleware/local.js). Veritabanında olduğu için sunucu kapanınca sıfırlanmıyor.

**Online kullanıcı ile ziyaretçi sayacı farkı?**
Ziyaretçi sayacı "bugüne kadar kaç kişi geldi", online "şu an kaç kişi var". `middleware/online.js` her istekte oturuma
`lastSeen` yazıyor, bu yüzden `Sessions` tablosundaki `updatedAt` güncelleniyor. `local.js` son 5 dakikada
güncellenen oturumları sayıyor. Çıkış yapınca oturum silindiği için sayı düşüyor.

**Site haritası neden dinamik?**
Menüler koda yazılmadı, `menus` tablosunda duruyor. `helpers/menuTree.js` onları ağaca çeviriyor,
`controller/user.js → buildSitemap` Haberler'in altına haberleri, Galeri'nin altına hatları ekliyor. Admin yeni
bir menü, haber veya hat eklediğinde hiçbir kod değişmeden haritada görünüyor. Aynı veriden `/sitemap.xml` de üretiliyor.

**Resim nereye kaydediliyor?**
`helpers/upload.js` (multer) dosyayı `public/images/fotogaleri/` klasörüne kaydediyor. Veritabanına (`photos`) sadece
`filename` ve `path` yazılıyor. Form `enctype="multipart/form-data"` olmak zorunda, yoksa dosya gitmez.

**Dosya formunda CSRF token neden adreste?**
csurf, multer'dan önce çalışıyor. multipart formun body'si o anda henüz okunmamış olduğu için token
`req.body`'de bulunamaz. Bu yüzden token'ı `action="...?_csrf=..."` ile adrese koyduk; csurf `req.query._csrf`'yi de okur.

**Slug nedir, nerede?**
`helpers/slugfield.js` başlığı URL'e uygun hale getiriyor ("Kadıköy Hattında..." → "kadikoy-hattinda..."). Haber
eklenirken `url` kolonuna yazılıyor, kullanıcı tarafında `/haber/:slug` ile aranıyor (`Anc.findOne({ where: { url } })`).
Admin tarafında id kullanılıyor, çünkü hoca slug'ı sadece kullanıcı tarafında istedi.

**Şifreler nasıl saklanıyor?**
`bcrypt.hash(şifre, 10)` ile hash'lenip saklanıyor. Girişte `bcrypt.compare` girilen şifreyi hash'le karşılaştırıyor.
Veritabanına bakan biri şifreyi göremez.

**3 kullanıcı türü nerede ayrılıyor?**
Roller `usercategories` tablosunda (Admin, Gözlemci). Girişte rol `req.session.role`'e yazılıyor.
`isAdmin` admin paneline, `isObserver` gözlemci sayfalarına izin veriyor. `navbar.ejs` role göre ekstra menüleri gösteriyor.
Ziyaretçi = giriş yapmamış kullanıcı.

**isAuth ile isAdmin farkı?**
isAuth "giriş yaptı mı?" sorusunun cevabı (kimlik doğrulama). isAdmin "bu sayfaya yetkisi var mı?" sorusunun cevabı (yetkilendirme).

**Hata middleware'i neden 4 parametreli?**
Express `(err, req, res, next)` imzasından onu hata yakalayıcı olarak tanıyor. Controller'da `next(err)` yazılınca
istek doğrudan oraya atlıyor.

**404 neden router'lardan sonra?**
Middleware'ler sırayla çalışır. Hiçbir router isteği karşılamazsa istek en alta düşer ve 404 middleware'ine gelir.

**async/await neden?**
Veritabanı işlemleri Promise döndürür. `await` sonuç gelene kadar bekler. Hatalar `try/catch` ile yakalanıp `next(err)`'e gönderilir.

**db.sync({ alter: true }) ne yapar?**
Modellere bakıp tabloları oluşturur; model değiştiyse tabloyu günceller. `force: true` ise tabloları silip baştan kurar.

**res.locals nedir?**
Bir istekte render edilen bütün EJS sayfalarının görebildiği değişkenler. Menüler, sayaçlar ve csrfToken buradan geliyor,
böylece her controller'da tek tek göndermemize gerek kalmıyor.

---

## 6. Çalışma yöntemi
1. Her gün 3 rastgele sayfa seç, yukarıdaki 4 adımı (Route → Controller → View → Token) **sesli** anlat.
2. Bir arkadaşına ya da Claude'a "bu satır ne yapıyor, silinse ne olur?" diye rastgele satır sordur.
3. Sunumda ilgili dosyayı VS Code'da açarken **Cmd + P** ile dosya adını yaz, **Cmd + Shift + O** ile fonksiyona atla.
