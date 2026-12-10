// ============================================================
// models/dummy-data.js  →  İLK VERİLER (hocanın dummy-data.js dosyası)
// ------------------------------------------------------------
// Proje ilk kez çalıştığında tablolar boş olur. Bu dosya:
//   roller, kullanıcılar, menüler, vapur hatları, haberler ve örnek fotoğrafları ekler.
// index.js'te db.sync()'ten SONRA çağrılır (önce tablolar oluşmalı).
//
// Sadece usercategories tablosu BOŞSA çalışır. Böylece sunucu her yeniden
// başladığında aynı veriler tekrar tekrar eklenmez.
//
// Giriş bilgileri:
//   Admin    → admin@vapurgoz.com    / 123456
//   Gözlemci → gozlemci@vapurgoz.com / 123456
// ============================================================

const bcrypt = require("bcrypt");
const slugField = require("../helpers/slugfield");
const userCategory = require("./usercategory");
const Users = require("./users");
const Anc = require("./anc");
const Menu = require("./menu");
const Line = require("./line");
const Photo = require("./photo");

async function populate() {
  const categoryCount = await userCategory.count();
  if (categoryCount > 0) return; // veri zaten var, hiçbir şey yapma

  // ---------- 1) ROLLER ----------
  // create = build + save (tek adımda ekler)
  const adminRole = await userCategory.create({ categoryname: "Admin" });
  const observerRole = await userCategory.create({ categoryname: "Gözlemci" });

  // ---------- 2) KULLANICILAR ----------
  // bcrypt.hash(şifre, 10) → 10 "salt round": şifre 2^10 kez karıştırılır.
  // await yazmazsak hash bitmeden kayıt yapılmaya çalışılır.
  const admin = await Users.create({
    name: "Safiye", surname: "Özkan", email: "admin@vapurgoz.com",
    password: await bcrypt.hash("123456", 10), usercategoryId: adminRole.id
  });
  const observer = await Users.create({
    name: "Deniz", surname: "Gözcü", email: "gozlemci@vapurgoz.com",
    password: await bcrypt.hash("123456", 10), usercategoryId: observerRole.id
  });

  // ---------- 3) MENÜLER (dinamik site haritasının kaynağı) ----------
  // link dolu olanlar sabit sayfalara gider, link'i boş olanlar /sayfa/<url> içerik sayfasıdır.
  await Menu.create({ title: "Ana Sayfa", url: "ana-sayfa", link: "/", sort: 1 });
  await Menu.create({ title: "Haberler", url: "haberler", link: "/haberler", sort: 2 });
  await Menu.create({ title: "Galeri", url: "galeri", link: "/galeri", sort: 3 });
  // "about" değişkenini tutuyoruz çünkü alt menüler onun id'sine bağlanacak
  const about = await Menu.create({ title: "Hakkımızda", url: "hakkimizda", link: null, sort: 4,
    content: "<p><strong>Vapurgöz</strong>, İstanbul vapurlarından çekilen fotoğraflarla Marmara Denizi'ndeki müsilaj ve kirliliği takip eden bir vatandaş bilimi platformudur.</p><p>Sloganımız: <em>Her vapur, Marmara'nın gözü.</em></p>" });
  // Alt menüler: parentId = üst menünün id'si
  // bulkCreate = birden fazla kaydı tek seferde ekler.
  await Menu.bulkCreate([
    { title: "Projenin Amacı", url: "projenin-amaci", parentId: about.id, sort: 1,
      content: "<p>Vapur yolcularının çektiği fotoğrafları hat hat toplayarak deniz yüzeyindeki değişimi görünür kılmak.</p>" },
    { title: "Nasıl Gözlemci Olunur?", url: "nasil-gozlemci-olunur", parentId: about.id, sort: 2,
      content: "<p>Gözlemci hesabıyla giriş yapan kullanıcılar <em>Gözlem Yükle</em> menüsünden fotoğraf gönderebilir. Fotoğraflar admin onayından sonra galeride yayınlanır.</p>" },
    { title: "Site Haritası", url: "site-haritasi", link: "/site-haritasi", sort: 5 }
  ]);

  // ---------- 4) VAPUR HATLARI ----------
  const lineNames = ["Kadıköy – Eminönü", "Üsküdar – Beşiktaş", "Kabataş – Adalar", "Karaköy – Haydarpaşa"];
  const lines = [];
  for (const name of lineNames) {
    lines.push(await Line.create({ name, url: slugField(name) }));
  }

  // ---------- 5) HABERLER ----------
  const newsData = [
    { title: "Kadıköy hattında müsilaj yoğunluğu arttı",
      exp: "<p>Son bir haftada Kadıköy – Eminönü hattından gelen gözlemlerde yüzeydeki müsilaj lekelerinin belirgin şekilde arttığı görüldü.</p>" },
    { title: "Gözlemci başvuruları başladı",
      exp: "<p>Vapurla düzenli seyahat eden herkes gözlemci olarak platforma katkı sağlayabilir.</p>" },
    { title: "Hafta sonu kıyı temizliği etkinliği",
      exp: "<p>Cumartesi sabahı Moda sahilinde gönüllü kıyı temizliği yapılacak.</p>" }
  ];
  for (const n of newsData) {
    await Anc.create({ ...n, isactive: true, url: slugField(n.title), userId: admin.id });
  }

  // ---------- 6) ÖRNEK FOTOĞRAFLAR ----------
  // Dosyalar public/images/fotogaleri/ klasöründe hazır duruyor.
  // Veritabanına resmin kendisi değil, sadece adı ve yolu yazılıyor (hocanın şartı).
  const titles = ["Sabah seferinde yüzey", "Gün batımında müsilaj", "Sakin deniz",
                  "İskele açıkları", "Akşam seferi", "Ada yolunda"];
  for (let i = 1; i <= 6; i++) {
    const filename = `ornek-${i}.jpg`;
    await Photo.create({
      title: titles[i - 1], filename, path: `/static/images/fotogaleri/${filename}`,
      isapproved: true, lineId: lines[(i - 1) % lines.length].id,
      userId: i % 2 === 0 ? observer.id : admin.id
    });
  }

  console.log("İlk veriler eklendi (admin@vapurgoz.com / 123456)");
}

module.exports = populate;
