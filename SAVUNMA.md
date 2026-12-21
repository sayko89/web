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
| 4. Token | `routes/admin.js`'te `router.get("/add/anc", csrf, ...)` → `middleware/csrf.js` token'ı `res.locals.csrfToken`'a koyar (hoca gibi sadece form içeren GET adreslerinde); formda `<input type="hidden" name="_csrf">` olarak durur. Form gönderilince `POST /admin/add/anc` → csurf token'ı kontrol eder → `post_addAnc` çalışır → `Anc.create()` → `res.redirect`. | `views/admin/add-anc.ejs`, `middleware/csrf.js` |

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
| `/profilim` | routes/user.js (isAuth, isObserver) | user.js → profile / post_changePassword | user/profile.ejs | gizli input |
| `/auth/login` | routes/auth.js | auth.js → getLogin / postLogin | auth/login.ejs | gizli input |
| `/auth/register` | routes/auth.js (csrf) | auth.js → getRegister / postRegister | auth/register.ejs | gizli input |
| `/admin` | routes/admin.js (isAuth, isAdmin) | admin.js → homePage | admin/index.ejs | form yok |
| `/admin/add/anc` | routes/admin.js | admin.js → get_addAnc / post_addAnc | admin/add-anc.ejs | gizli input |
| `/admin/edit/anc/:id` | routes/admin.js | admin.js → get_editAnc / post_editAnc | admin/edit-anc.ejs | gizli input |
| `/admin/add/photo` | routes/admin.js (+ upload.single) | gallery.js → get_addPhoto / post_addPhoto | admin/add-photo.ejs | adreste `?_csrf=` |
| `/admin/add/menu` | routes/admin.js | menu.js → get_addMenu / post_addMenu | admin/add-menu.ejs | gizli input |
| `/admin/add/user` | routes/admin.js [isAdmin] | admin.js → get_addUser / post_addUser | admin/add-user.ejs | gizli input |
| `/admin/edit/user/:id` | routes/admin.js [isAdmin] | admin.js → get_editUser / post_editUser | admin/edit-user.ejs | gizli input |
| olmayan adres | — | index.js → 404 middleware'i | error/404.ejs | — |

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
- **onDelete: "RESTRICT"**: haberi olan kullanıcı silinemez, fotoğrafı olan hat silinemez (denenirse listede uyarı çıkar).
- **Menü → alt menü ilişkisi bilerek `SET NULL`**: üst menü silinince alt menüler silinmez, ana menüye dönüşür. Workbench'te `menus` tablosunun Foreign Keys sekmesinde `SET NULL` görünmesinin sebebi bu.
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
Hoca XML'in ham gösterilmemesini istedi: site haritası sayfasının altındaki script `/sitemap.xml`'i `fetch` ile alıp
`DOMParser` ile ayrıştırıyor ve her `<loc>`'u tabloya satır yapıyor (`views/user/sitemap.ejs` sonu).

**Resim nereye kaydediliyor?**
`helpers/upload.js` (multer) dosyayı `public/images/fotogaleri/` klasörüne kaydediyor. Veritabanına (`photos`) sadece
`filename` ve `path` yazılıyor. Form `enctype="multipart/form-data"` olmak zorunda, yoksa dosya gitmez.

**Dosya formunda CSRF token neden adreste?**
csurf, multer'dan önce çalışıyor. multipart formun body'si o anda henüz okunmamış olduğu için token
`req.body`'de bulunamaz. Bu yüzden token'ı `action="...?_csrf=..."` ile adrese koyduk; csurf `req.query._csrf`'yi de okur.

**Slug nedir, nerede?**
`helpers/slugfield.js` başlığı URL'e uygun hale getiriyor ("Kadıköy Hattında..." → "kadikoy-hattinda..."). Haber
eklenirken `url` kolonuna yazılıyor, kullanıcı tarafında `/haber/:slug` ile aranıyor (`Anc.findAll({ where: { url } })` → `selectedData[0]`, hocanın viewAnc'i gibi).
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
Bir istekte render edilen bütün EJS sayfalarının görebildiği değişkenler. Menüler ve sayaçlar `local.js`'ten, csrfToken ise route'a eklenen `csrf.js`'ten geliyor,
böylece her controller'da tek tek göndermemize gerek kalmıyor.

---

## 6. Hocanın derste özellikle söyledikleri (25 Kasım ses kayıtları)

> "Nasıl oluyor, nereden gönderiyorsun, frontend'de nerede yazdın, kullanıcı giriş yaptı mı yapmadı nerede kontrol
> ediyorsun, hangi satırda yetkilendirme yapıyorsun... Ezbere istemiyoruz, anlayarak yapın."

**"Kullanıcının giriş yaptığını nerede kontrol ediyorsun?"**
`middleware/isAuth.js` içindeki `if (!req.session.isAuth)` satırında. `isAuth` girişte `controller/auth.js → postLogin`
içinde `req.session.isAuth = true` ile yazılıyor.

**"Hangi satırda yetkilendirme yapıyorsun?"**
`middleware/isPanel.js` (panele kim girebilir: Admin + Editör) ve `middleware/isAdmin.js` (sadece Admin: kullanıcılar, menüler)
içindeki `if` satırlarında. `routes/admin.js`'te `router.use(isAuth, isPanel)` tüm panele, `isAdmin` ise kullanıcı ve menü satırlarına bağlı. Gözlemci sayfaları için `middleware/isObserver.js`,
menülerde gösterme/gizleme için `views/partials/navbar.ejs` içindeki `if (isAdmin || isModerator)` ve `if (role === "Gözlemci" ...)` (değişkenler `middleware/local.js`'ten).

**"En az 3 rol" — hangileri?** (veritabanında 3 rol + giriş yapmamış ziyaretçi)
1. **Ziyaretçi:** giriş yapmamış; haberler, galeri, site haritası.
2. **Gözlemci:** giriş yapınca kullanıcı tarafında 3 özellik açılır: *Gözlem yükle*, *Gözlemlerim*, *Profilim*.
3. **Editör:** admin paneline girer ama sadece haberleri, fotoğrafları ve hatları yönetir; kullanıcı ve menü sayfaları ona kapalı.
4. **Admin:** her şey; menüler, kullanıcı ekleme ve rol atama dahil.
Roller `usercategories` tablosunda (Admin, Editör, Gözlemci); kullanıcıya `usercategoryId` ile bağlı (association).
Kontrol: `routes/admin.js` → `router.use(isAuth, isPanel)` panele Admin + Editör'ü alır; kullanıcı/menü satırlarındaki
`isAdmin` Editör'ü durdurur. Gözlemci sayfalarında `isObserver`. Kenar menüde `if (isAdmin)` (`partials/admin-top.ejs`).

**"Beni hatırla nasıl çalışıyor?"** (derste gösterilen yöntemin aynısı)
1. `views/auth/login.ejs`: checkbox `name="cbhatirla" value="1"`.
2. `controller/auth.js → postLogin`: şifre doğruysa ve kutu işaretliyse
   `res.cookie("email", ...)` ve `res.cookie("password", ...)` → bilgiler tarayıcıya cookie olarak yazılır.
   İşaret kaldırılmışsa `res.clearCookie("email")`, `res.clearCookie("password")` ile silinir.
3. `controller/auth.js → getLogin`: `req.cookies.email`, `req.cookies.password` okunur
   (`index.js` → `app.use(cookieParser())` sayesinde) ve `authInfo` olarak sayfaya gönderilir.
4. `login.ejs`: `value="<%= authInfo.email %>"` ile form dolu gelir, cookie'de şifre varsa kutu işaretli gelir.
Görmek için: F12 → Application → Cookies → localhost:3000 → `email`, `password`.
Oturumun kendisi (giriş yapıldı mı?) ayrı: `connect.sid` cookie'si + MySQL'deki **Sessions** tablosu.
Ek soru gelirse: "Gerçek bir sitede şifre cookie'ye düz metin yazılmaz; burada dersteki örneği uyguladım."

**"Haberi kimin yazdığını nasıl değiştiriyorsun?"** (dersteki edit-anc'in aynısı)
1. `controller/admin.js → get_editAnc`: `Users.findAll({ raw: true })` ile bütün kullanıcılar alınır, `users` olarak sayfaya gönderilir.
2. `views/admin/edit-anc.ejs`: `users.forEach` ile her kullanıcı bir `<option>` olur;
   `element.id == data.userId ? "selected"` → haberi şu an kim yazdıysa açılır listede o seçili gelir.
3. `post_editAnc`: `anc.userId = req.body.user` → `anc.save()` ile UPDATE.
4. Liste sayfasında yazan kişi `include: Users` (JOIN) ile geliyor → `item.user.name`. Bu, index.js'teki `Anc.belongsTo(Users)` ilişkisi sayesinde.

**"Silme nasıl çalışıyor? Linkli Evet ile Post Evet farkı ne?"** (dersteki list-anc / list-user modal'ı)
1. Listedeki Sil butonu `data-id`, `data-title` taşır ve `data-bs-toggle="modal"` ile onay penceresini açar.
2. Sayfanın sonundaki jQuery kodu (`$(".delete-btn").click(...)`) id ve başlığı pencereye yazar;
   "Linkli Evet"in `href`'ini `/admin/delete/anc/<id>` yapar, gizli `ancid` input'unu doldurur.
3. **Linkli Evet** → `GET /admin/delete/anc/:id` → `get_deleteAnc` (`req.params.id`) → `anc.destroy()`.
   **Post Evet** → `POST /admin/delete/anc` → `post_deleteAnc` (`req.body.ancid`) → `anc.destroy()`.
4. POST daha güvenli: GET'e CSRF token eklenmez, POST'ta csurf `_csrf`'i kontrol eder. Kullanıcılarda da aynısı
   (`/admin/delete/user/:id` ve `POST /admin/delete/user`, gizli `userid`) → hocanın "Siz yazın" bıraktığı kısım.
   Admin kendini silemez (controller'da `req.session.userid` kontrolü, listede kendi satırında Sil butonu yok).

**"Kullanıcı ekleme formunda doğrulama nerede?"**
İki yerde: tarayıcıda **jQuery Validate** (`add-user.ejs` sonundaki `$("form[name='userform']").validate({ rules, messages })`,
jQuery ve eklenti `partials/admin-top.ejs`'te yükleniyor) ve sunucuda: modelde `validate` kuralları (`models/users.js`) + controller'da `throw` (`post_addUser`: e-posta var mı, şifre 6 karakter mi). Hata olursa catch bloğu formu mesajla ve girilen bilgilerle tekrar açar.

**"Backend'den slider'a veriyi nerede gönderiyorsun, nerede alıyorsun?"**
Gönderim: `controller/user.js → homePage` içinde `Photo.findAll(...)` ile son 5 onaylı fotoğraf alınıyor, `res.render("user/index", { photos })`.
Alım: `views/user/index.ejs` içinde `photos.forEach` ile her fotoğraf bir `carousel-item` oluyor; `p.path` resmin yolu,
`p.line.name` ilişkiden gelen hat adı. Slider'ın kendisi Bootstrap carousel (hazır bileşen; hoca bunun iç işleyişini sormuyor).

**"Resmi nereye yüklüyorsun, link mi kullanıyorsun?"**
Link yok. Admin panelinde *Fotoğraflar → Fotoğraf yükle* (`views/admin/add-photo.ejs`). `helpers/upload.js` (multer) dosyayı
`public/images/fotogaleri/` klasörüne kaydediyor, veritabanına sadece adı ve yolu yazılıyor. Silerken hem kayıt hem dosya
siliniyor (`controller/gallery.js → post_deletePhoto`, `fs.unlink`).

**"Foreign key'de RESTRICT, CASCADE, SET NULL farkı?"** (Workbench'te *Foreign Keys* sekmesi)
- RESTRICT / NO ACTION: bağlı kayıt varsa silme reddedilir (bizim seçimimiz: haberi olan kullanıcı silinemez).
- CASCADE: ana kayıt silinince bağlı kayıtlar da silinir.
- SET NULL: ana kayıt silinince bağlı kayıtların yabancı anahtarı NULL olur.
Kodda: `index.js` → `onDelete: "RESTRICT", onUpdate: "RESTRICT"`. users → ancs ilişkisi: `ancs.userId` kolonu.

**"Deploy ettin mi?"**
Gerek yok; hoca lokalde çalışmasını istiyor. `npm start` → `nodemon index.js` → http://localhost:3000.

---

## 7. Çalışma yöntemi
1. Her gün 3 rastgele sayfa seç, yukarıdaki 4 adımı (Route → Controller → View → Token) **sesli** anlat.
2. Bir arkadaşına ya da Claude'a "bu satır ne yapıyor, silinse ne olur?" diye rastgele satır sordur.
3. Sunumda ilgili dosyayı VS Code'da açarken **Cmd + P** ile dosya adını yaz, **Cmd + Shift + O** ile fonksiyona atla.


## 8. Hocanın sunumları → projede nerede?

Hoca "bunu nerede yaptın?" diye sorarsa bu tablodan dosyayı aç.

| Sunum / konu | Projede | Dosya |
|---|---|---|
| Sunum-3: Sequelize, `define`, `sync({alter:true})`, `create`, `findAll`, `findByPk`, `save`, `destroy` | Bütün CRUD işlemleri | `models/*.js`, `controller/admin.js` |
| Sunum-3: Silme GET ve POST ile (iki yöntem) | Haber/kullanıcı silme penceresi: Linkli Evet / Post Evet | `views/admin/list-anc.ejs`, `get_deleteAnc`, `post_deleteAnc` |
| Sunum-4: One-to-many (`hasMany` / `belongsTo`), foreignKey otomatik (`userId`, `usercategoryId`, `lineId`) | Rol–kullanıcı, kullanıcı–haber, hat–fotoğraf, menü–alt menü | `index.js` (İLİŞKİLER bölümü) |
| Sunum-4: Controller ile route'ları sadeleştirme (MVC) | Her route bir controller fonksiyonu çağırır | `routes/*.js` → `controller/*.js` |
| Sunum-4: onDelete RESTRICT, hata `err.name` ile catch'te ele alınıp mesajla listeye dönme | Fotoğrafı olan hat / haberi olan kullanıcı silinemez, uyarı çıkar | `gallery.js → post_deleteLine`, `admin.js → post_deleteUser` |
| Sunum-4: Lazy loading (`countBlogs`, `getBlogs`) | Hat silmeden önce `line.countPhotos()` | `controller/gallery.js → post_deleteLine` |
| Sunum-4: Eager loading (`include` = JOIN) | Haber listesinde yazar, kullanıcı listesinde rol, hat listesinde fotoğraflar | `admin.js → listAnc`, `listUser`, `gallery.js → listLine` |
| Sunum-4: Slugify, SEO link, aynı url olmasın / url düzeltilebilsin | Haber, menü ve hatta aynı ad → `-2`; haber düzenlemede slug alanı | `helpers/slugfield.js → uniqueSlug`, `views/admin/edit-anc.ejs` |
| Sunum-4: Sayfalama (`limit`, `offset`, pagination.ejs) | Haberler sayfası 3'er 3'er, `?page=2` | `user.js → newsList`, `views/partials/pagination.ejs` |
| Sunum-5: Register (`register.ejs`, get/post), bcrypt, navbar'da Kayıt ol / Giriş | Gözlemci olarak kayıt ol | `auth.js → getRegister / postRegister`, `views/auth/register.ejs` |
| Sunum-5: Cookie, "beni hatırla" | E-posta + şifre cookie'de, form dolu gelir | `auth.js → getLogin / postLogin`, `index.js → cookieParser()` |
| Sunum-5: Session + connect-session-sequelize (Sessions tablosu) | Oturum MySQL'de | `middleware/config_Session.js` |
| Sunum-5: `res.locals` (isAuth, fullname, isAdmin, isModerator) | Her EJS bu değişkenleri görür | `middleware/local.js` |
| Sunum-5: Route koruma (`isAuth`, `?url=` ile geri dönme) | Giriş yapmadan panele girilemez | `middleware/isAuth.js`, `auth.js → postLogin` |
| Sunum-5: Session ile sayfalar arası mesaj (`{ text, class }`) | "Email hatalı", "zaten kayıtlı", silme uyarıları | `req.session.message` → `delete req.session.message` |
| Sunum-5: CSRF (`csurf`, `_csrf`, `csrf.js` sadece form GET'lerinde, dosya formunda `?_csrf=`) | Bütün formlar | `index.js`, `middleware/csrf.js`, `routes/*.js`, `add-photo.ejs` |
| Sunum-5: Roller, `isAdmin` / `isModerator` middleware'leri, menülerin role göre değişmesi | Admin / Editör / Gözlemci; Editör = hocanın Moderator'ü | `middleware/isAdmin.js`, `isPanel.js`, `isObserver.js`, `partials/admin-top.ejs` |
| Sunum-5: Kullanıcıya göre yetki (moderatör sadece kendi bloglarını görür) | Editör panelde sadece kendi haberlerini görür, düzenler, siler | `admin.js → listAnc` (`where`), `haberYetkisiVar` |
| Sunum-6: Client-side validation | jQuery Validate | `views/admin/add-user.ejs`, `edit-user.ejs` |
| Sunum-6: try içinde `throw`, catch'te formu mesaj ve eski değerlerle (values) tekrar render; POST route'una csrf | Haber, kullanıcı, menü ekle/düzelt; hat ekle; fotoğraf ve gözlem yükleme; kayıt ol | `admin.js → post_addAnc`, `post_addUser`; `routes/admin.js` |
| Sunum-6: Model validation (`notEmpty`, `len`, `isEmail`, `msg`), `SequelizeValidationError` | Haber başlığı/metni, kullanıcı adı/soyadı/e-postası | `models/anc.js`, `models/users.js`, `admin.js → hataMesaji` |
| Sunum-6: Custom validation (modelde kendi fonksiyonun) | Menünün sabit linki `/` ile başlamalı | `models/menu.js → siteIciLink` |
| Sunum-6: Ödev: hata olunca form boş gelmesin | Bütün formlar girilen bilgilerle geri gelir | `values` değişkeni |
| Sunum-6: Global hata yönetimi `next(err)`, 500 ve 404 sayfaları | `views/error/404.ejs`, `500.ejs` (+ yetki için `403.ejs`) | `index.js` (404 ve hata middleware'leri) |

**Bilerek yapmadıklarım (sorulursa):**
- *Nodemailer ile mail ve şifre sıfırlama (Sunum-5):* Gmail uygulama şifresi gerektiriyor ve localde gösterilecek. Proje kriterlerinde yok.
- *Many-to-many roller (Sunum-5):* Hocanın repodaki projesi gibi her kullanıcının tek rolü var (`usercategory`, one-to-many). Kriter "en az 3 rol" ve bu yapıyla sağlanıyor.
- *Email'de `unique: true` (Sunum-6):* `sync({ alter: true })` MySQL'de her açılışta aynı unique index'i tekrar ekliyor; bu yüzden e-posta kontrolü controller'da `findAll` ile yapılıyor.
- *Şifreyi `afterValidate` hook'unda hash'leme (Sunum-6):* Şifreyi controller'da `bcrypt.hash` ile hash'liyoruz (hocanın repodaki kodu gibi).

**9 Aralık dersinde hocanın kriter kriter söyledikleri → projede**

| Hocanın sözü | Projede |
|---|---|
| Site map ağaç gibi, menü eklenince kendiliğinden gelmeli | Menü tablosundan üretiliyor, admin menü ekleyince haritada ve XML'de görünüyor |
| XML sitemap artı puan ama ham gösterilmemeli, ayrıştırılmalı | `/sitemap.xml` + site haritası sayfasında `DOMParser` ile tablo |
| Sayaç veritabanında ve IP kontrollü (2–3 saat) | `visitors` tablosu, aynı IP 3 saat içinde sayılmaz (`middleware/visitor.js`) |
| Online sayısı anlık, biri çıkınca düşmeli | Son 5 dakikada hareket eden oturumlar (`Sessions` tablosu); çıkış yapınca hemen düşer |
| Haber: admin panelinden ekle, sil, düzelt | `/admin/list/anc` |
| Resim dosya olarak yüklenmeli, link değil; klasöre kaydedilip DB'de adı/yolu | multer → `public/images/fotogaleri`, `photos` tablosunda `filename` ve `path` |
| Galeri basit olmamalı: tıklayınca büyüsün, slider olabilir | GLightbox (tıklayınca büyür) + ana sayfada Bootstrap carousel |
| Tek sayfa olmaz, admin paneli şart; en az 3 kullanıcı türü; yetkili kullanıcıya 1–2 ekstra menü; admin kullanıcı ekler, roller kategoriyle | Admin / Editör / Gözlemci (+ ziyaretçi); Gözlemci'ye 3 menü; `usercategories` tablosu |
| POST edilen bütün formlarda CSRF | 16 formun hepsinde `_csrf` (dosya formlarında `?_csrf=`) |
| Slug sadece kullanıcı tarafında | `/haber/:slug`, `/galeri/:slug`, `/sayfa/:slug`; admin tarafı id ile |


## 9. Workbench'te dikkat

- `lines` MySQL'de ayrılmış bir kelime. Hatlar tablosunu sorgularken ters tırnak kullan: ``SELECT * FROM `lines`;``
  (Tırnaksız yazarsan sözdizimi hatası alırsın. Uygulamada sorun yok, Sequelize tablo adlarını her zaman tırnaklıyor.)
- Diğer tablolar normal yazılır: `SELECT * FROM ancs;`, `SELECT * FROM users;`, `SELECT * FROM Sessions;`
- Yabancı anahtarları görmek: tabloya sağ tık → Alter Table → Foreign Keys sekmesi.
  `ancs`, `users`, `photos` → RESTRICT; `menus` → SET NULL (bilerek, yukarıya bak).

## 10. Uçtan uca testte bulunan güvenlik ve hata düzeltmeleri

Hoca "bunu neden böyle yazdın?" derse kısa cevaplar:

| Ne | Nerede | Neden |
|---|---|---|
| **Çıkış, silme bitince yönlendiriyor** | `controller/auth.js → signout`: `req.session.destroy(err => { ... res.redirect(...) })` | Derste `await req.session.destroy()` yazılıyordu. Ama `destroy` Promise döndürmüyor, callback alıyor; `await` beklemiyor. Bizde `online.js` her istekte oturuma yazdığı için silme bitmeden gelen istek oturumu geri yazıyordu ve bazen çıkış yapılamıyordu. Silme bitince yönlendirince sorun çözüldü |
| **Rol her istekte veritabanından okunuyor** | `middleware/local.js` | Rol girişte oturuma yazılıyor. Admin bir kullanıcının rolünü değiştirir ya da onu silerse, o kullanıcı çıkış yapana kadar eski yetkisiyle kalıyordu. Artık her istekte rol tazeleniyor; silinen hesabın girişi düşüyor |
| **Yüklenen dosyanın uzantısı türünden geliyor** | `helpers/upload.js` | Dosya adı `x.html` olup türü resim gibi gösterilirse `.html` olarak kaydedilip sayfa gibi açılabilirdi. Artık uzantı dosyanın türünden (`image/png` → `.png`) veriliyor |
| **Girişten sonra sadece site içi adrese dönülüyor** | `controller/auth.js → postLogin` | `/auth/login?url=https://baska-site.com` gibi bir link kullanıcıyı girişten sonra yabancı siteye götürebilirdi. Artık `url` sadece `/` ile başlayan site içi adres olabilir |
| **Alt menülü menü başka menünün altına taşınamıyor** | `controller/menu.js → post_editMenu` | Menü iki seviyeli. Taşınsaydı alt menüleri üçüncü seviyede kalıp kaybolurdu |
| **Sayfa numarası, olmayan kayıt, eksik alan** | `user.js → newsList`, `admin.js`, `menu.js`, `auth.js` | `?page=-1`, `/admin/edit/anc/9999` gibi adresler ya da eksik form alanları hata sayfası (500) yerine ilk sayfa, 404 ya da uyarı gösteriyor |
| **Veritabanı hataları Türkçe** | `helpers/hataMesaji.js` | İngilizce SQL mesajı kullanıcıya gösterilmiyor; ayrıntısı terminale yazılıyor |
| **Demo haberler bir kez ekleniyor** | `models/dummy-data.js` + `data/.demo-haberler-eklendi` | Dolu veritabanında demo haberler bir kez eklenip işaret dosyası yazılıyor; silinen demo haber yeniden başlatınca geri gelmiyor |

Bilerek hocanın yöntemiyle bırakılanlar: "Beni hatırla" şifreyi cookie'ye yazıyor, "Linkli Evet" GET ile siliyor.
`npm audit` uyarıları csurf, Sequelize ve nodemon'un iç paketlerinden geliyor; `npm audit fix --force` bu paketleri
çok eski sürümlere düşürüp projeyi bozacağı için çalıştırılmadı.
