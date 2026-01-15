<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Maintenance</title>
  <style>
    body{font-family:system-ui,Segoe UI,Roboto,Arial,sans-serif;margin:0;background:#0b1220;color:#e5e7eb}
    .wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}
    .card{max-width:720px;width:100%;background:#0f1a33;border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:28px}
    h1{margin:0 0 8px;font-size:28px}
    p{margin:0 0 16px;line-height:1.6;color:#cbd5e1}
    .badge{display:inline-block;padding:6px 10px;border-radius:999px;background:rgba(59,130,246,.15);border:1px solid rgba(59,130,246,.35);color:#93c5fd;font-size:12px;margin-bottom:14px}
    .row{display:flex;gap:10px;flex-wrap:wrap}
    a.btn{display:inline-block;text-decoration:none;color:#0b1220;background:#93c5fd;padding:10px 14px;border-radius:12px;font-weight:600}
    .muted{font-size:12px;color:#94a3b8;margin-top:14px}
    code{background:rgba(255,255,255,.08);padding:2px 6px;border-radius:8px}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="badge">503 • Maintenance Mode</div>
      <h1>Website sedang maintenance</h1>
      <p>
        Kami sedang melakukan pemeliharaan sistem agar layanan lebih stabil.
        Silakan coba lagi beberapa saat.
      </p>

      <div class="row">
        <a class="btn" href="/">Coba lagi</a>
      </div>

      <div class="muted">
        Jika kamu admin dan memakai secret, akses: <code>/SECRET_KAMU</code>
      </div>
    </div>
  </div>
</body>
</html>
