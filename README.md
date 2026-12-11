# Mochi – The Little Companion

Open `index.html` in any modern browser. No install, no downloads: all art is drawn in code (Canvas) and all sounds are made with the Web Audio API.

## Task 3 – Detailed architecture (local build to online hosting)

```mermaid
flowchart TD
  subgraph B[1. Build game - HTML5 Canvas]
    B1[Source: index.html layout, style.css monochrome UI, game.js engine] --> B2[game.js modules: sprite + 4-emotion face system, level data, physics + collision, input, Web Audio, game states]
    B2 --> B3[assets/ mochi, environment, sounds - optional; sprites generated in code]
    B3 --> B4[Local test: open index.html or python -m http.server 8000]
    B4 --> B5[Production bundle: same 3 files + assets/, optional minify, zip]
  end
  subgraph U[2. Upload - SFTP / File Manager]
    U1[SFTP client e.g. FileZilla or sftp CLI, port 22, SSH key] --> U3
    U2[Hosting panel File Manager: upload zip, extract] --> U3
    U3[Web root e.g. /var/www/mochi or public_html/mochi]
  end
  subgraph C[3. Config - Nginx / Apache]
    C1[Server block / VirtualHost: domain, root, index index.html] --> C2[MIME types for .js .css, gzip compression, cache headers]
    C2 --> C3[HTTPS with Let's Encrypt, file permissions 644 / 755]
  end
  subgraph R[Runtime in the player's browser]
    R1[DNS resolves domain] --> R2[Server returns index.html, style.css, game.js] --> R3[requestAnimationFrame loop draws Mochi on canvas]
  end
  subgraph T[4. Test]
    T1[Functional: move, jump, Space-run, double-click, feed zone, 4 emotion buttons, menus, victory] --> T2[DevTools: no console errors, all files 200 OK]
    T2 --> T3[Chrome, Firefox, Edge, Safari; different screen sizes; low-end PC frame rate]
  end
  B5 --> U1 & U2
  U3 --> C1
  C3 --> R1 --> T1
  T3 -- bug found --> B1
  T3 -- all pass --> L[Live: share the URL]
```

Minimal Nginx config:
```nginx
server { listen 80; server_name mochi.example.com; root /var/www/mochi; index index.html;
  gzip on; gzip_types text/css application/javascript;
  location / { try_files $uri $uri/ =404; } }
```
Apache: put the files in `public_html/mochi/`; `DirectoryIndex index.html` is the default.
Note: this project has been built and tested locally only; it has not been hosted yet.
