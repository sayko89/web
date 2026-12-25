<div align="center">

# Vapurgöz

**Her vapur, Marmara'nın gözü.**

Vapur yolcularının çektiği fotoğraflarla Marmara'daki müsilajı ve kirliliği hat hat takip eden bir gözlem portalı.

[![Testler](https://github.com/sayko89/web/actions/workflows/test.yml/badge.svg)](https://github.com/sayko89/web/actions/workflows/test.yml)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-1d7a4f)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4-0b1b24)](https://expressjs.com)
[![MySQL](https://img.shields.io/badge/MySQL-Sequelize-1764d8)](models/)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-6b8591)](LICENSE)

[Özellikler](#özellikler) · [Kurulum](#kurulum) · [Nasıl çalışır?](#nasıl-çalışır) · [Testler](#testler) · [Güvenlik](#güvenlik) · [Sınırlar](#sınırlar) · [English](README.md)

</div>

![Vapurgöz ana sayfası: Boğaz'da bir vapur fotoğrafı, slogan ve hatların son durumunu gösteren tabela](docs/images/ana-sayfa.jpg)

Samsun Üniversitesi Yazılım Mühendisliği **YZM309 Web Programlama** dersi final projem. Fikir, takımımızla ikinci olduğumuz IBM x Kodluyoruz Sürdürülebilirlik Hackathonu'ndaki [Vapurgöz](https://github.com/sayko89/kodluyoruz) projesinden geliyor. Orada gemilerdeki filtre sensörlerini simüle etmiştik; burada veriyi yolcular fotoğraf çekerek topluyor.

## Özellikler

- **Gözlem yükleme ve onay:** Gözlemci fotoğrafı ve vapur hattını seçip gönderir. Fotoğraf, Admin ya da Editör onaylayınca galeride görünür.
- **Hatların son durumu:** Ana sayfadaki tabela her hattın gözlem sayısını ve son gözlem tarihini gösterir.
- **Galeri:** Hatta göre filtrelenir, fotoğrafa tıklayınca büyür.
- **Haberler:** CKEditor ile yazılır, adresleri başlıktan üretilir (`/haber/marmara-isiniyor-...`).
- **Dinamik menü ve site haritası:** Panelden eklenen menü, haber ya da hat hem `/site-haritasi` sayfasına hem `/sitemap.xml` dosyasına kendiliğinden girer.
- **Sayaçlar:** Toplam ziyaretçi (aynı IP 3 saat içinde bir kez sayılır) ve son 5 dakikada sitede olanlar.

| Admin paneli | Galeri |
|---|---|
| ![Admin panelinde haber listesi](docs/images/admin-haberler.png) | ![Hatta göre filtrelenen gözlem galerisi](docs/images/galeri.png) |

### Kim ne yapabilir?

| | Ziyaretçi | Gözlemci | Editör | Admin |
|---|:---:|:---:|:---:|:---:|
| Haberleri, galeriyi ve site haritasını görmek | ✓ | ✓ | ✓ | ✓ |
| Gözlem yüklemek, kendi gözlemlerini ve profilini görmek | | ✓ | | ✓ |
| Haber yazmak | | | ✓ (yalnızca kendininkileri düzenler) | ✓ |
| Fotoğraf onaylamak, vapur hatlarını yönetmek | | | ✓ | ✓ |
| Kullanıcı ve menü yönetmek | | | | ✓ |

Siteye kayıt olan herkes Gözlemci olur. Diğer rolleri yalnızca Admin verebilir.

## Kurulum

[Node.js](https://nodejs.org) 20+ ve [MySQL](https://dev.mysql.com/downloads/mysql/) gerekir.

1. MySQL'de veritabanını oluştur:
   ```sql
   CREATE DATABASE vapurgoz CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci;
   ```
2. Projeyi indir ve paketleri kur:
   ```bash
   git clone https://github.com/sayko89/web.git
   cd web
   npm install
   ```
3. `data/config.local.example.js` dosyasını `data/config.local.js` adıyla kopyala ve MySQL şifreni yaz. Bu dosya `.gitignore`'da olduğu için şifren GitHub'a gitmez.
4. Çalıştır:
   ```bash
   npm start
   ```

Site `http://localhost:3000` adresinde açılır. Tablolar ve örnek veriler ilk çalıştırmada kendiliğinden oluşur.

| Rol | E-posta | Şifre |
|---|---|---|
| Admin | admin@vapurgoz.com | 123456 |
| Editör | editor@vapurgoz.com | 123456 |
| Gözlemci | gozlemci@vapurgoz.com | 123456 |

Bunlar yalnızca kendi bilgisayarında denemek için. Siteyi yayına alacaksan önce bu şifreleri ve `middleware/config_Session.js` içindeki `secret` değerini değiştir.

<details>
<summary><b>Windows'ta MySQL'i ilk kez kuruyorsan</b></summary>

1. [MySQL Server](https://dev.mysql.com/downloads/mysql/) sayfasından **Windows (x86, 64-bit), MSI Installer** dosyasını indirip kur.
2. Kurulumun sonunda açılan **MySQL Configurator**'da root şifresini belirle ve not al. "Configure MySQL Server as a Windows Service" seçili kalsın; böylece MySQL bilgisayarla birlikte açılır. Port 3306 kalabilir.
3. [MySQL Workbench](https://dev.mysql.com/downloads/workbench/)'i kur, aç ve **Local instance MySQL** bağlantısına tıkla. Yoksa `+` ile ekle: Hostname `127.0.0.1`, Username `root`.
4. Yeni bir sorgu sekmesine yukarıdaki `CREATE DATABASE` satırını yazıp ⚡ ile çalıştır.

</details>

<details>
<summary><b>Sık karşılaşılan sorunlar</b></summary>

| Mesaj | Çözüm |
|---|---|
| PowerShell'de `running scripts is disabled` | VS Code terminalinde `+` yanındaki oktan **Command Prompt** seç. |
| `Access denied for user` | `data/config.local.js` içindeki şifre yanlış. |
| `Unknown database 'vapurgoz'` | Kurulumun 1. adımını (`CREATE DATABASE`) yap. |
| `connect ECONNREFUSED` | MySQL çalışmıyor. Windows'ta Hizmetler'den MySQL'i başlat. |

Bütün verileri silip baştan başlamak için `index.js` içindeki `db.sync({ alter: true })` satırını bir kez `db.sync({ force: true })` yapıp çalıştır, sonra geri al.

</details>

## Nasıl çalışır?

Node.js, Express, EJS ve MySQL (Sequelize) ile MVC yapısında yazıldı.

```mermaid
flowchart LR
  T[Tarayıcı] --> S[Oturum<br/>+ CSRF kontrolü]
  S --> L[Sayaçlar, menüler,<br/>güncel rol]
  L --> R[routes/]
  R --> Y{Yetkisi<br/>var mı?}
  Y -- hayır --> H[Giriş sayfası<br/>ya da 403]
  Y -- evet --> C[controller/]
  C <--> M[(models/<br/>MySQL)]
  C --> V[views/<br/>EJS]
  V --> T
```

Rol her istekte veritabanından okunur. Admin birinin rolünü değiştirirse ya da hesabını silerse, o kişinin açık oturumu da hemen etkilenir.

<details>
<summary><b>Veritabanı şeması</b></summary>

```mermaid
erDiagram
  usercategories ||--o{ users : "rol"
  users ||--o{ ancs : "yazar"
  users ||--o{ photos : "yükler"
  lines ||--o{ photos : "hat"
  menus |o--o{ menus : "alt menü"
```

Haberi ya da fotoğrafı olan kullanıcı ve fotoğrafı olan hat silinemez (`RESTRICT`). Üst menü silinince alt menüleri ana menüye dönüşür (`SET NULL`). İlişkisi olmayan iki tablo daha var: `visitors` ve oturumların tutulduğu `Sessions`.

</details>

<details>
<summary><b>Hangi özellik hangi dosyada?</b></summary>

| Özellik | Dosyalar |
|---|---|
| Giriş, kayıt, çıkış | `controller/auth.js`, `middleware/config_Session.js` |
| Yetki kontrolü | `middleware/isAuth.js`, `isPanel.js`, `isAdmin.js`, `isObserver.js` |
| CSRF | `index.js` (csurf), `middleware/csrf.js` |
| Haberler | `models/anc.js`, `controller/admin.js` |
| Galeri ve gözlem yükleme | `helpers/upload.js`, `models/photo.js`, `controller/gallery.js`, `controller/user.js` |
| Menü ve site haritası | `models/menu.js`, `helpers/menuTree.js`, `controller/menu.js`, `controller/user.js` |
| Ziyaretçi sayacı | `models/visitor.js`, `middleware/visitor.js` |
| Online kullanıcı | `middleware/online.js`, `middleware/local.js` |
| Slug | `helpers/slugfield.js` |

Bir sayfanın kodunu bulmak için `routes/` altındaki dosyaların başındaki adres haritasına bak. Her controller fonksiyonunun üstünde de route'u ve render ettiği view yazıyor.

</details>

## Testler

```bash
npm test
```

13 uçtan uca test siteyi `vapurgoz_test` adlı ayrı bir veritabanıyla açar ve tarayıcı gibi istek atar; kendi verilerine dokunmaz. Rollerin hangi sayfaları açabildiğini, giriş yönlendirmelerini, CSRF'yi, gözlem yükleme ve onay akışını, slug çakışmasını ve site haritasını kontrol eder. MySQL'in çalışıyor olması gerekir. Aynı testler `main` dalına her push'ta GitHub Actions'ta da çalışır.

## Güvenlik

- Şifreler bcrypt ile hash'lenir.
- Bütün POST formlarında CSRF token'ı var.
- Yüklenen dosyada tarayıcının bildirdiği tür kontrol edilir (jpg, png, webp, gif; en fazla 5 MB). Uzantıyı da sunucu verir, yani `.html` adlı bir dosya resim diye yüklense bile sayfa olarak açılmaz.
- Girişten sonraki yönlendirme yalnızca site içi adreslere gider.

## Sınırlar

Bu bir ders projesi; yayına almadan önce şunların değişmesi gerekir:

- **"Beni hatırla" şifreyi cookie'ye düz metin yazıyor.** Derste gördüğümüz yöntem bu. Cookie JavaScript'e kapalı ama şifre yine de tarayıcıda duruyor. Doğrusu, şifre yerine rastgele üretilmiş bir token saklamak.
- **Silme penceresindeki "Linkli Evet" GET isteğiyle siliyor,** yani CSRF token'ı kontrol edilmiyor. "Post Evet" güvenli olan yol; ikisi arasındaki farkı göstermek için birlikte duruyorlar.
- Haber ve sayfa metinleri HTML olarak, temizlenmeden basılıyor. Yazabilenler yalnızca Admin ve Editör.
- `csurf` paketi artık geliştirilmiyor.
- Cookie kabul etmeyen istemciler (botlar gibi) her istekte yeni oturum açtığı için online sayısını şişirebilir.

## Depo yapısı

```
index.js        Giriş noktası: middleware sırası, router'lar, tablo ilişkileri
data/           Veritabanı ayarları ve bağlantısı
models/         Tablolar ve ilk veriler (dummy-data.js)
middleware/     Oturum, yetki, CSRF, sayaçlar, ortak veriler
routes/         Adres → controller eşlemesi
controller/     İsteği işleyen fonksiyonlar
helpers/        Slug, dosya yükleme, menü ağacı, hata mesajları
views/          EJS sayfaları (user, admin, auth, error, partials)
public/         CSS ve yüklenen fotoğraflar
test/           Uçtan uca testler
```

## Lisans

Kod [MIT](LICENSE) lisanslıdır. Örnek vapur fotoğrafı bu lisansın dışındadır; kaynağı [Wikimedia Commons, File:Emin_Kul.jpg](https://commons.wikimedia.org/wiki/File:Emin_Kul.jpg), lisansı kaynak sayfadaki gibidir.
