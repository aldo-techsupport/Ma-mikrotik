<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>419 - Page Expired</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#0b1220;color:#e5e7eb}
    .wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}
    .card{max-width:860px;width:100%;display:grid;grid-template-columns:1fr;gap:20px;
          background:#0f1a33;border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:22px}
    @media (min-width: 900px){ .card{grid-template-columns:360px 1fr; align-items:center;} }
    .badge{display:inline-block;padding:6px 10px;border-radius:999px;background:rgba(245,158,11,.12);
           border:1px solid rgba(245,158,11,.35);color:#fbbf24;font-size:12px;margin-bottom:12px}
    h1{margin:0 0 10px;font-size:28px}
    p{margin:0 0 16px;line-height:1.6;color:#cbd5e1}
    .actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
    a.btn, button.btn{
      appearance:none;border:0;cursor:pointer;text-decoration:none;
      display:inline-flex;align-items:center;justify-content:center;
      padding:10px 14px;border-radius:12px;font-weight:700
    }
    .primary{background:#fbbf24;color:#0b1220}
    .secondary{background:rgba(255,255,255,.08);color:#e5e7eb;border:1px solid rgba(255,255,255,.12)}
    .small{font-size:12px;color:#94a3b8;margin-top:14px}
    code{background:rgba(255,255,255,.08);padding:2px 6px;border-radius:8px}
    #lottie{width:100%;height:320px}
    @media (min-width: 900px){ #lottie{height:360px} }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div>
        <div id="lottie" aria-label="Animation"></div>
      </div>

      <div>
        <div class="badge">419 • Page Expired</div>
        <h1>Session kamu sudah habis</h1>
        <p>
          Halaman ini sudah kedaluwarsa (biasanya karena <b>session habis</b> atau <b>CSRF token tidak cocok</b>).
          Silakan refresh halaman atau login ulang.
        </p>

        <div class="actions">
          <button class="btn primary" onclick="window.location.reload()">Refresh</button>
          <a class="btn secondary" href="{{ url()->previous() }}">Kembali</a>
          <a class="btn secondary" href="{{ route('login') }}">Login</a>
        </div>

        <div class="small">
          Tips: kalau sering terjadi, cek config session & CSRF. File animasi: <code>/lottie/page-expired.json</code>
        </div>
      </div>
    </div>
  </div>

  <!-- Lottie Web (CDN) -->
  <script src="https://unpkg.com/lottie-web@5.12.2/build/player/lottie.min.js"></script>
  <script>
    (function () {
      const el = document.getElementById('lottie');

      // Load animation JSON dari public/
      window.lottie.loadAnimation({
        container: el,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        path: '/lottie/page-expired.json'
      });
    })();
  </script>
</body>
</html>
