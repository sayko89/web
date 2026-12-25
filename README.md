<div align="center">

# Vapurgöz

**Every ferry is an eye on the Marmara.**

An observation portal that tracks sea snot (mucilage) and pollution in the Sea of Marmara, ferry line by ferry line, using photos taken by passengers.

[![Tests](https://github.com/sayko89/web/actions/workflows/test.yml/badge.svg)](https://github.com/sayko89/web/actions/workflows/test.yml)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-1d7a4f)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4-0b1b24)](https://expressjs.com)
[![MySQL](https://img.shields.io/badge/MySQL-Sequelize-1764d8)](models/)
[![License: MIT](https://img.shields.io/badge/license-MIT-6b8591)](LICENSE)

[Features](#features) · [Setup](#setup) · [How it works](#how-it-works) · [Tests](#tests) · [Security](#security) · [Limitations](#limitations) · [Türkçe](README.tr.md)

</div>

![Vapurgöz home page: a ferry on the Bosphorus, the slogan and a board showing the latest status of each line](docs/images/ana-sayfa.jpg)

<div align="center"><sub>The site's interface, code comments and sample content are in Turkish. "Vapurgöz" combines <i>vapur</i> (ferry) and <i>göz</i> (eye).</sub></div>

This is my final project for the **YZM309 Web Programming** course in Software Engineering at Samsun University. The idea comes from [Vapurgöz](https://github.com/sayko89/kodluyoruz), the project that won my team second place at the IBM x Kodluyoruz Sustainability Hackathon. There we simulated filter sensors on ships; here passengers collect the data by taking photos.

## Features

- **Photo upload and approval:** An Observer picks a photo and a ferry line and submits it. It appears in the gallery once an Admin or Editor approves it.
- **Line status board:** The board on the home page shows the number of observations and the latest observation date for each line.
- **Gallery:** Photos can be filtered by line and open full size when clicked.
- **News:** Written in CKEditor, with addresses generated from the title (`/haber/marmara-isiniyor-...`).
- **Dynamic menu and sitemap:** A menu, news item or line added from the panel shows up in both `/site-haritasi` and `/sitemap.xml` automatically.
- **Counters:** Total visitors (the same IP counts once every 3 hours) and people on the site in the last 5 minutes.

| Admin panel | Gallery |
|---|---|
| ![News list in the admin panel](docs/images/admin-haberler.png) | ![Observation gallery filtered by ferry line](docs/images/galeri.png) |

### Who can do what?

| | Visitor | Observer | Editor | Admin |
|---|:---:|:---:|:---:|:---:|
| View news, the gallery and the sitemap | ✓ | ✓ | ✓ | ✓ |
| Upload observations, see their own observations and profile | | ✓ | | ✓ |
| Write news | | | ✓ (can edit only their own) | ✓ |
| Approve photos, manage ferry lines | | | ✓ | ✓ |
| Manage users and menus | | | | ✓ |

Everyone who signs up becomes an Observer. Only an Admin can assign the other roles.

## Setup

You need [Node.js](https://nodejs.org) 20+ and [MySQL](https://dev.mysql.com/downloads/mysql/).

1. Create the database in MySQL:
   ```sql
   CREATE DATABASE vapurgoz CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci;
   ```
2. Download the project and install the packages:
   ```bash
   git clone https://github.com/sayko89/web.git
   cd web
   npm install
   ```
3. Copy `data/config.local.example.js` to `data/config.local.js` and enter your MySQL password. The file is in `.gitignore`, so your password never reaches GitHub.
4. Start it:
   ```bash
   npm start
   ```

The site opens at `http://localhost:3000`. Tables and sample data are created on the first run.

| Role | Email | Password |
|---|---|---|
| Admin | admin@vapurgoz.com | 123456 |
| Editor | editor@vapurgoz.com | 123456 |
| Observer | gozlemci@vapurgoz.com | 123456 |

These accounts are only for trying the site on your own computer. Before putting it online, change these passwords and the `secret` value in `middleware/config_Session.js`.

<details>
<summary><b>Installing MySQL on Windows for the first time</b></summary>

1. Download and install **Windows (x86, 64-bit), MSI Installer** from the [MySQL Server](https://dev.mysql.com/downloads/mysql/) page.
2. In **MySQL Configurator**, which opens at the end of the installation, set a root password and write it down. Keep "Configure MySQL Server as a Windows Service" selected so MySQL starts with the computer. Port 3306 is fine.
3. Install [MySQL Workbench](https://dev.mysql.com/downloads/workbench/), open it and click **Local instance MySQL**. If it is missing, add it with `+`: Hostname `127.0.0.1`, Username `root`.
4. Paste the `CREATE DATABASE` line above into a new query tab and run it with ⚡.

</details>

<details>
<summary><b>Common problems</b></summary>

| Message | Fix |
|---|---|
| `running scripts is disabled` in PowerShell | In the VS Code terminal, choose **Command Prompt** from the arrow next to `+`. |
| `Access denied for user` | The password in `data/config.local.js` is wrong. |
| `Unknown database 'vapurgoz'` | Do step 1 of the setup (`CREATE DATABASE`). |
| `connect ECONNREFUSED` | MySQL is not running. On Windows, start it from Services. |

To delete all data and start over, change `db.sync({ alter: true })` in `index.js` to `db.sync({ force: true })`, run it once, then change it back.

</details>

## How it works

Built with Node.js, Express, EJS and MySQL (Sequelize) in an MVC structure.

```mermaid
flowchart LR
  T[Browser] --> S[Session<br/>+ CSRF check]
  S --> L[Counters, menus,<br/>current role]
  L --> R[routes/]
  R --> Y{Allowed?}
  Y -- no --> H[Login page<br/>or 403]
  Y -- yes --> C[controller/]
  C <--> M[(models/<br/>MySQL)]
  C --> V[views/<br/>EJS]
  V --> T
```

The role is read from the database on every request. If an Admin changes someone's role or deletes their account, that person's open session is affected right away.

<details>
<summary><b>Database schema</b></summary>

```mermaid
erDiagram
  usercategories ||--o{ users : "role"
  users ||--o{ ancs : "writes"
  users ||--o{ photos : "uploads"
  lines ||--o{ photos : "line"
  menus |o--o{ menus : "submenu"
```

`ancs` holds the news items. A user with news or photos, or a line with photos, cannot be deleted (`RESTRICT`). When a parent menu is deleted, its submenus become main menus (`SET NULL`). Two more tables have no relations: `visitors`, and `Sessions`, which stores the sessions.

</details>

<details>
<summary><b>Which feature is in which file?</b></summary>

| Feature | Files |
|---|---|
| Login, sign-up, logout | `controller/auth.js`, `middleware/config_Session.js` |
| Access control | `middleware/isAuth.js`, `isPanel.js`, `isAdmin.js`, `isObserver.js` |
| CSRF | `index.js` (csurf), `middleware/csrf.js` |
| News | `models/anc.js`, `controller/admin.js` |
| Gallery and photo upload | `helpers/upload.js`, `models/photo.js`, `controller/gallery.js`, `controller/user.js` |
| Menu and sitemap | `models/menu.js`, `helpers/menuTree.js`, `controller/menu.js`, `controller/user.js` |
| Visitor counter | `models/visitor.js`, `middleware/visitor.js` |
| Online users | `middleware/online.js`, `middleware/local.js` |
| Slugs | `helpers/slugfield.js` |

To find the code behind a page, check the address map at the top of each file in `routes/`. The comment above each controller function also names its route and the view it renders.

</details>

## Tests

```bash
npm test
```

13 end-to-end tests start the site with a separate database called `vapurgoz_test` and send requests the way a browser would, so your own data is not touched. They check which pages each role can open, login redirects, CSRF, the upload and approval flow, slug collisions and the sitemap. MySQL has to be running. The same tests run on GitHub Actions on every push to `main`.

## Security

- Passwords are hashed with bcrypt.
- Every POST form has a CSRF token.
- Uploads are checked by the file type the browser reports (jpg, png, webp, gif; 5 MB at most). The server also sets the extension, so a `.html` file uploaded as an image does not open as a page.
- Redirects after login only go to addresses within the site.

## Limitations

This is a course project. These need to change before it goes online:

- **"Remember me" writes the password to a cookie in plain text.** This is the method we learned in class. JavaScript cannot read the cookie, but the password still sits in the browser. The right way is to store a random token instead.
- **"Linkli Evet" (Yes, by link) in the delete dialog deletes with a GET request,** so no CSRF token is checked. "Post Evet" (Yes, by POST) is the safe one; both are there to show the difference.
- News and page texts are printed as HTML without sanitizing. Only Admins and Editors can write them.
- The `csurf` package is no longer maintained.
- Clients that do not accept cookies, such as bots, open a new session on every request and can inflate the online count.

## Repository layout

```
index.js        Entry point: middleware order, routers, table relations
data/           Database settings and connection
models/         Tables and sample data (dummy-data.js)
middleware/     Session, access control, CSRF, counters, shared data
routes/         Address → controller mapping
controller/     Functions that handle requests
helpers/        Slugs, file upload, menu tree, error messages
views/          EJS pages (user, admin, auth, error, partials)
public/         CSS and uploaded photos
test/           End-to-end tests
```

## License

The code is under the [MIT](LICENSE) license. The sample ferry photo is not covered by it; its source is [Wikimedia Commons, File:Emin_Kul.jpg](https://commons.wikimedia.org/wiki/File:Emin_Kul.jpg), under the license given on that page.
