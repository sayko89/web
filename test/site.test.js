// ============================================================
// test/site.test.js  →  SİTENİN UÇTAN UCA TESTLERİ   (npm test)
// ------------------------------------------------------------
// Gerçek siteyi ayrı bir veritabanıyla (vapurgoz_test) ve ayrı bir portta açar,
// tarayıcı gibi istek atıp cevabı kontrol eder. Kendi vapurgoz veritabanına dokunmaz.
// Gereken: MySQL çalışıyor olmalı, şifre data/config.local.js ya da data/config.js içinde olmalı.
// ============================================================

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");

const DB = "vapurgoz_test";
const PORT = 3999;
const ADRES = "http://localhost:" + PORT;
const kok = path.join(__dirname, "..");
const galeri = path.join(kok, "public/images/fotogaleri");

const yerel = path.join(kok, "data/config.local.js");
const config = { ...require("../data/config"), ...(fs.existsSync(yerel) ? require(yerel) : {}) };

let sunucu, sql;

before(async () => {
  sql = await mysql.createConnection({ host: config.host, user: config.user, password: config.password, allowPublicKeyRetrieval: true });
  await sql.query(`DROP DATABASE IF EXISTS ${DB}`);
  await sql.query(`CREATE DATABASE ${DB} CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci`);
  await sql.query(`USE ${DB}`);

  sunucu = spawn(process.execPath, ["index.js"], { cwd: kok, env: { ...process.env, DB_NAME: DB, PORT } });
  await new Promise((hazir, hata) => {
    let cikti = "";
    const oku = d => { cikti += d; if (cikti.includes("Sunucu çalışıyor")) hazir(); };
    sunucu.stdout.on("data", oku);
    sunucu.stderr.on("data", oku);
    sunucu.on("exit", () => hata(new Error("Sunucu açılamadı:\n" + cikti)));
  });
});

after(async () => {
  if (sunucu) sunucu.kill();
  if (sql) {
    await sql.query(`DROP DATABASE IF EXISTS ${DB}`);
    await sql.end();
  }
});

// Cookie'leri aklında tutan küçük bir tarayıcı. Yönlendirmeleri takip etmez, böylece nereye gittiğini görürüz.
function tarayici() {
  const cookies = {};
  async function istek(adres, ayar = {}) {
    const cookie = Object.entries(cookies).map(([k, v]) => k + "=" + v).join("; ");
    const cevap = await fetch(ADRES + adres, { redirect: "manual", ...ayar, headers: { cookie } });
    for (const c of cevap.headers.getSetCookie()) {
      const [, ad, deger] = c.match(/^([^=]+)=([^;]*)/);
      cookies[ad] = deger;
    }
    return { kod: cevap.status, git: cevap.headers.get("location"), html: await cevap.text(), headers: cevap.headers };
  }
  const token = async adres => (await istek(adres)).html.match(/_csrf(?:" value="|=)([^"]+)"/)[1];
  return {
    ac: istek,
    token,
    // Formu açıp token'ı alır, sonra gönderir
    async gonder(sayfa, veri, hedef = sayfa) {
      return istek(hedef, { method: "POST", body: new URLSearchParams({ _csrf: await token(sayfa), ...veri }) });
    },
    async giris(kim, sifre = "123456", adres = "/auth/login") {
      return this.gonder(adres, { email: kim + "@vapurgoz.com", password: sifre });
    }
  };
}

test("herkese açık sayfalar açılır, olmayan sayfa 404 verir", async () => {
  const t = tarayici();
  const adresler = ["/", "/haberler", "/galeri", "/galeri/kadikoy-eminonu", "/sayfa/hakkimizda", "/site-haritasi", "/sitemap.xml", "/auth/login", "/auth/register"];
  for (const a of adresler) assert.equal((await t.ac(a)).kod, 200, a);
  for (const a of ["/yok", "/haber/yok", "/galeri/yok", "/sayfa/yok"]) assert.equal((await t.ac(a)).kod, 404, a);
});

test("haber sayfalama: hatalı sayı ilk sayfayı, büyük sayı son sayfayı açar", async () => {
  const t = tarayici();
  for (const p of ["-1", "abc", "0"]) assert.equal((await t.ac("/haberler?page=" + p)).kod, 200, p);
  assert.equal((await t.ac("/haberler?page=99")).git, "/haberler?page=3"); // 8 haber, sayfada 3
});

test("giriş yapmadan panele girilmez; girişten sonra istenen sayfaya dönülür", async () => {
  const t = tarayici();
  const { git } = await t.ac("/admin/list/anc?a=1&b=2");
  assert.equal(git, "/auth/login?url=" + encodeURIComponent("/admin/list/anc?a=1&b=2"));
  assert.equal((await t.giris("admin", "yanlis", git)).git, git); // yanlış şifrede adres kaybolmaz
  assert.equal((await t.giris("admin", "123456", git)).git, "/admin/list/anc?a=1&b=2");
});

test("giriş linki yabancı siteye götürmez", async () => {
  for (const url of ["https://ornek.com", "//ornek.com", "/\\ornek.com"]) {
    assert.equal((await tarayici().giris("admin", "123456", "/auth/login?url=" + encodeURIComponent(url))).git, "/admin", url);
  }
});

test("her rol sadece kendi sayfalarını açar", async () => {
  const beklenen = {
    admin:    { "/admin": 200, "/admin/list/users": 200, "/admin/list/menu": 200, "/gozlem/yukle": 200 },
    editor:   { "/admin": 200, "/admin/list/anc": 200, "/admin/list/photo": 200, "/admin/list/users": 403, "/admin/list/menu": 403, "/gozlem/yukle": 403 },
    gozlemci: { "/admin": 403, "/gozlem/yukle": 200, "/gozlemlerim": 200, "/profilim": 200 }
  };
  for (const [rol, sayfalar] of Object.entries(beklenen)) {
    const t = tarayici();
    await t.giris(rol);
    for (const [a, kod] of Object.entries(sayfalar)) assert.equal((await t.ac(a)).kod, kod, rol + " " + a);
  }
});

test("Editör'e giremeyeceği 'Gözlem yükle' düğmesi gösterilmez", async () => {
  const e = tarayici(), g = tarayici();
  await e.giris("editor");
  await g.giris("gozlemci");
  assert.ok(!(await e.ac("/")).html.includes('href="/gozlem/yukle"'));
  assert.ok((await g.ac("/")).html.includes('href="/gozlem/yukle"'));
});

test("CSRF token'ı olmayan form reddedilir", async () => {
  const t = tarayici();
  await t.giris("admin");
  const cevap = await t.ac("/admin/add/line", { method: "POST", body: new URLSearchParams({ name: "Sahte hat" }) });
  assert.equal(cevap.kod, 403);
});

test("Editör haber ekler, başkasının haberini silemez", async () => {
  const t = tarayici();
  await t.giris("editor");
  for (let i = 0; i < 2; i++) {
    const c = await t.gonder("/admin/add/anc", { title: "Test haberi çok özel", explain: "<p>metin</p>", isActive: "1" });
    assert.equal(c.git, "/admin/list/anc");
  }
  assert.equal((await t.ac("/haber/test-haberi-cok-ozel")).kod, 200);
  assert.equal((await t.ac("/haber/test-haberi-cok-ozel-2")).kod, 200); // aynı başlık → farklı slug
  const [[haber]] = await sql.query("SELECT a.id FROM ancs a JOIN users u ON u.id = a.userId WHERE u.email = 'admin@vapurgoz.com' LIMIT 1");
  await t.gonder("/admin/list/anc", { ancid: haber.id }, "/admin/delete/anc");
  const [kalan] = await sql.query("SELECT id FROM ancs WHERE id = ?", [haber.id]);
  assert.equal(kalan.length, 1);
});

test("gözlem onaydan sonra yayınlanır, silinince dosyası da silinir", async () => {
  const g = tarayici(), a = tarayici();
  await g.giris("gozlemci");
  await a.giris("admin");
  const [[hat]] = await sql.query("SELECT id FROM `lines` LIMIT 1");
  const yukle = async (ad, tur) => {
    const form = new FormData();
    form.set("title", "Test gözlemi");
    form.set("lineId", hat.id);
    form.set("image", new Blob(["x"], { type: tur }), ad);
    return g.ac("/gozlem/yukle?_csrf=" + await g.token("/gozlem/yukle"), { method: "POST", body: form });
  };
  assert.match((await yukle("sahte.html", "text/html")).html, /Sadece resim dosyası/);
  assert.equal((await yukle("deniz.jpg", "image/jpeg")).git, "/gozlemlerim");

  const [[foto]] = await sql.query("SELECT id, filename FROM photos WHERE title = 'Test gözlemi'");
  const dosya = path.join(galeri, foto.filename);
  try {
    assert.ok(fs.existsSync(dosya));
    assert.ok(!(await g.ac("/galeri")).html.includes("Test gözlemi"));
    await a.gonder("/admin/list/photo", { id: foto.id }, "/admin/approve/photo");
    assert.ok((await g.ac("/galeri")).html.includes("Test gözlemi"));
    await a.gonder("/admin/list/photo", { id: foto.id }, "/admin/delete/photo");
    await new Promise(r => setTimeout(r, 200)); // fs.unlink arka planda biter
    assert.ok(!fs.existsSync(dosya));
  } finally {
    fs.rmSync(dosya, { force: true });
  }
});

test("yeni eklenen menü site haritasına kendiliğinden girer", async () => {
  const t = tarayici();
  await t.giris("admin");
  await t.gonder("/admin/add/menu", { title: "Test menüsü", content: "<p>içerik</p>", sort: "9", isActive: "1" });
  assert.ok((await t.ac("/site-haritasi")).html.includes("/sayfa/test-menusu"));
  assert.ok((await t.ac("/sitemap.xml")).html.includes("/sayfa/test-menusu"));
});

test("kayıt olan kullanıcı Gözlemci olur, şifresi hash'lenir, hesabı silinince oturumu düşer", async () => {
  const t = tarayici();
  const c = await t.gonder("/auth/register", { name: "Test", surname: "Kişi", email: "test@vapurgoz.com", password: "123456", password2: "123456" });
  assert.equal(c.git, "/auth/login");
  await t.giris("test");
  assert.equal((await t.ac("/gozlemlerim")).kod, 200);
  const [[u]] = await sql.query("SELECT password FROM users WHERE email = 'test@vapurgoz.com'");
  assert.match(u.password, /^\$2[aby]\$10\$/);
  await sql.query("DELETE FROM users WHERE email = 'test@vapurgoz.com'");
  assert.equal((await t.ac("/gozlemlerim")).git, "/auth/login?url=%2Fgozlemlerim");
});

test("beni hatırla cookie'leri JavaScript'e kapalıdır, çıkış oturumu siler", async () => {
  const t = tarayici();
  const c = await t.gonder("/auth/login", { email: "admin@vapurgoz.com", password: "123456", cbhatirla: "1" });
  const kayitli = c.headers.getSetCookie().filter(x => /^(email|password)=/.test(x));
  assert.equal(kayitli.length, 2);
  for (const x of kayitli) assert.match(x, /HttpOnly/);
  await t.ac("/auth/signout");
  assert.equal((await t.ac("/admin")).kod, 302);
});

test("admin panelinde açık olan bölüm menüde işaretlenir", async () => {
  const t = tarayici();
  await t.giris("admin");
  for (const [adres, link] of [["/admin", "/admin"], ["/admin/list/anc", "/admin/list/anc"], ["/admin/add/user", "/admin/list/users"]]) {
    const isaretli = [...(await t.ac(adres)).html.matchAll(/class="nav-link active" href="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(isaretli, [link], adres);
  }
});
