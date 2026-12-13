/* =========================================================================
   CampusLoop · versi frontend murni (tanpa PHP, tanpa server)
   - Semua form dijalankan di browser: pindah ke halaman tujuan + pesan sukses
   - Pencarian & filter barang berjalan di browser (data contoh di demo-data.js)
   - LoopGuide menjawab di browser dengan pembaca kalimat sederhana
   ========================================================================= */
(function () {
  'use strict';
  var DATA = window.CL_LISTINGS || [];
  var FILES = window.CL_FILES || [];
  var ME = 2; // akun demo Nadia

  function root() {
    var s = document.querySelector('script[src$="frontend-sim.js"]');
    return s ? s.getAttribute('src').replace('assets/js/frontend-sim.js', '') : '';
  }
  var ROOT = root();
  var path = location.pathname.split('/').pop() || 'index.html';
  var LOGGED_IN = /-in\.html$/.test(path) || !!document.querySelector('.app-content') || /^(dashboard|my-listings|requests|transactions?|points|leaderboard|vouchers|profile|loopguide|listing-form|report)/.test(path);
  var IS_ADMIN = location.pathname.indexOf('/admin/') !== -1;

  function exists(name) { return FILES.indexOf(name) !== -1; }
  function pageFor(base) {               // "listing-3" -> versi login bila ada
    if (LOGGED_IN && exists(base + '-in.html')) return base + '-in.html';
    return base + '.html';
  }
  function go(target, type, msg) {
    if (msg) sessionStorage.setItem('cl_flash', JSON.stringify({ type: type || 'success', msg: msg }));
    location.href = ROOT + target;
  }
  function stay(type, msg) {
    sessionStorage.setItem('cl_flash', JSON.stringify({ type: type || 'success', msg: msg }));
    location.reload();
  }
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  function rupiah(n) { return 'Rp' + Math.round(n).toLocaleString('id-ID'); }
  function fixLinks(html) {
    return html
      .replace(/href="listing\.php\?id=(\d+)"/g, function (m, id) { return 'href="' + ROOT + pageFor('listing-' + id) + '"'; })
      .replace(/src="assets\//g, 'src="' + ROOT + 'assets/');
  }

  /* ---------- pesan flash setelah pindah halaman ---------- */
  function showFlash() {
    var raw = sessionStorage.getItem('cl_flash');
    if (!raw) return;
    sessionStorage.removeItem('cl_flash');
    var f = JSON.parse(raw);
    var html = '<div class="alert alert-' + f.type + '" role="status"><span>' + esc(f.msg) + '</span></div>';
    var main = document.querySelector('.app-content');
    if (main) { main.insertAdjacentHTML('afterbegin', html); return; }
    var header = document.querySelector('header');
    var box = '<div class="container" style="padding-top:16px">' + html + '</div>';
    if (header) header.insertAdjacentHTML('afterend', box); else document.body.insertAdjacentHTML('afterbegin', box);
  }

  /* ---------- semua form aksi ---------- */
  function val(form, name) { var el = form.querySelector('[name="' + name + '"]'); return el ? el.value : ''; }
  var TX_MSG = {
    verify_confirm: ['success', 'Pembayaran dikonfirmasi. Serahkan barang; pembeli akan menekan "Barang diterima".'],
    verify_reject: ['info', 'Bukti ditolak. Pembeli bisa upload ulang.'],
    confirm_received: ['success', 'Transaksi selesai. Kamu dapat +10 Loop Points. Jangan lupa beri rating.'],
    mark_returned: ['success', 'Ditandai sudah dikembalikan. Menunggu pemilik mengonfirmasi.'],
    confirm_returned: ['success', 'Peminjaman selesai dan barang bisa dipinjam lagi. Kamu dapat +10 Loop Points.'],
    cancel: ['info', 'Transaksi dibatalkan. Barang kembali tersedia.']
  };
  var ADMIN_MSG = {
    user_status: function (f) { return val(f, 'account_status') === 'suspended' ? 'Akun ditangguhkan. User tidak bisa masuk sampai diaktifkan lagi.' : 'Akun diaktifkan kembali.'; },
    listing_status: function (f) { return /active|available/.test(val(f, 'status')) ? 'Listing diaktifkan kembali.' : 'Listing dinonaktifkan.'; },
    listing_photo: function () { return 'Foto listing diganti.'; },
    category_save: function (f) { return val(f, 'category_id') ? 'Kategori diperbarui.' : 'Kategori ditambahkan.'; },
    category_delete: function () { return 'Kategori dihapus.'; },
    reward_save: function (f) { return val(f, 'reward_id') ? 'Reward diperbarui. Voucher yang sudah ditukar tetap memakai nilai lamanya.' : 'Reward ditambahkan.'; },
    reward_toggle: function () { return 'Status reward diubah.'; },
    report_decide: function () { return 'Laporan diproses. Pelapor bisa melihat hasilnya.'; }
  };

  function handle(kind, form) {
    switch (kind) {
      case 'login':
        return /^admin/.test(val(form, 'email')) ? go('admin/index.html', 'success', 'Selamat datang kembali!') : go('dashboard.html', 'success', 'Selamat datang kembali!');
      case 'register':
        return go('dashboard.html', 'success', 'Akunmu sudah jadi. Lengkapi info rekening di Profil jika ingin menjual barang dengan transfer.');
      case 'logout':
        return go('index.html', 'success', 'Kamu sudah keluar. Sampai jumpa!');
      case 'listing_save':
        return go('my-listings.html', 'success', val(form, 'listing_id') ? 'Perubahan listing disimpan.' : 'Listing terbit! Request yang masuk akan muncul di menu Request.');
      case 'listing_delete':
        return go('my-listings.html', 'success', 'Listing dihapus dari daftar.');
      case 'request_create':
        return go(exists('requests-tab-out.html') ? 'requests-tab-out.html' : 'requests.html', 'success', 'Request terkirim. Kamu akan melihat statusnya di menu Request.');
      case 'request_cancel':
        return go(exists('requests-tab-out.html') ? 'requests-tab-out.html' : 'requests.html', 'success', 'Request dibatalkan.');
      case 'request_decide':
        return val(form, 'decision') === 'reject' ? stay('info', 'Request ditolak.') : stay('success', 'Request disetujui. Request lain untuk barang ini otomatis ditolak.');
      case 'transaction_action':
        var d = val(form, 'do');
        if (d === 'pay') return stay('success', val(form, 'payment_method') === 'cod' ? 'COD dipilih. Bayar tunai saat ketemuan, penjual akan mengonfirmasi.' : 'Bukti transfer terkirim. Tunggu penjual memverifikasi.');
        var m = TX_MSG[d] || ['success', 'Perubahan disimpan.'];
        return stay(m[0], m[1]);
      case 'review_save':
        return stay('success', 'Terima kasih atas rating-nya! +5 Loop Points.');
      case 'report_save':
        return go('report.html', 'success', 'Laporan terkirim. Admin akan meninjau dan kamu bisa melihat statusnya di halaman ini.');
      case 'redeem':
        var code = 'LOOP-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        return go('vouchers.html', 'success', 'Berhasil! Voucher ' + code + ' siap dipakai.');
      case 'profile_save':
        var s = val(form, 'section');
        return stay('success', s === 'bank' ? 'Info rekening disimpan.' : s === 'password' ? 'Password berhasil diganti.' : 'Data akun disimpan.');
      case 'admin':
        var fn = ADMIN_MSG[val(form, 'do')];
        return stay('success', fn ? fn(form) : 'Perubahan disimpan.');
      default:
        return stay('success', 'Perubahan disimpan.');
    }
  }

  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    var action = form.getAttribute('action') || '';
    if (action.indexOf('#demo-') !== 0) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (form.id === 'guideForm') { sendGuide(); return; }
    if (typeof form.checkValidity === 'function' && !form.checkValidity()) { form.reportValidity(); return; }
    handle(action.slice(6), form);
  }, true);

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#demo-"]');
    if (!a) return;
    ev.preventDefault();
    handle(a.getAttribute('href').slice(6), document.createElement('form'));
  }, true);

  /* ---------- pencarian & filter di halaman Jelajahi ---------- */
  function browseFilter() {
    var grid = document.querySelector('.listing-grid');
    var form = document.getElementById('filterForm');
    if (!form) return;
    var p = new URLSearchParams(location.search);
    var keys = []; p.forEach(function (v, k) { if (k !== 'page' && v !== '') keys.push(k); });
    if (!keys.length) return;

    var q = (p.get('q') || '').toLowerCase().trim();
    var type = p.get('type') || '';
    var cat = parseInt(p.get('category') || '0', 10);
    var conds = p.getAll('condition[]');
    var min = p.get('min_price') !== null && p.get('min_price') !== '' ? +p.get('min_price') : null;
    var max = p.get('max_price') !== null && p.get('max_price') !== '' ? +p.get('max_price') : null;
    var sort = p.get('sort') === 'cheapest' ? 'cheapest' : 'newest';

    var rows = DATA.filter(function (l) {
      if (LOGGED_IN && l.owner === ME) return false;
      if (q && (l.title + ' ' + l.desc).toLowerCase().indexOf(q) === -1) return false;
      if (type && l.type !== type) return false;
      if (cat && l.cat !== cat) return false;
      if (conds.length && conds.indexOf(l.cond) === -1) return false;
      if (min !== null && l.price < min) return false;
      if (max !== null && l.price > max) return false;
      return true;
    });
    rows.sort(function (a, b) { return sort === 'cheapest' ? (a.price - b.price || (a.created < b.created ? 1 : -1)) : (a.created < b.created ? 1 : -1); });

    // isi ulang form sesuai pencarian
    if (form.q) form.q.value = p.get('q') || '';
    form.querySelectorAll('input[name=type]').forEach(function (r) { r.checked = r.value === type; });
    if (form.category) form.category.value = cat ? String(cat) : '';
    form.querySelectorAll('input[name="condition[]"]').forEach(function (c) { c.checked = conds.indexOf(c.value) !== -1; });
    if (form.min_price) form.min_price.value = min !== null ? min : '';
    if (form.max_price) form.max_price.value = max !== null ? max : '';
    var sortSel = document.getElementById('sort'); if (sortSel) sortSel.value = sort;
    var hiddenSort = form.querySelector('input[name=sort]'); if (hiddenSort) hiddenSort.value = sort;
    var price = document.getElementById('priceFilter'); if (price) price.classList.toggle('hidden', type === 'donate' || type === 'borrow');

    // ringkasan & hasil
    var bar = document.querySelector('.result-bar .muted');
    if (bar) bar.innerHTML = '<strong style="color:var(--ink)">' + rows.length + ' barang</strong> ditemukan' + (q ? ' untuk "' + esc(p.get('q')) + '"' : '');
    var section = (grid || document.querySelector('.card.empty')).parentNode;
    var pag = section.querySelector('.pagination'); if (pag) pag.remove();
    var empty = section.querySelector('.card.empty'); if (empty) empty.remove();
    if (grid) grid.remove();
    if (rows.length) {
      section.insertAdjacentHTML('beforeend', '<div class="listing-grid cols-3">' + rows.map(function (l) { return fixLinks(l.card); }).join('') + '</div>');
    } else {
      section.insertAdjacentHTML('beforeend', '<div class="card empty"><p><strong>Belum ada barang yang cocok.</strong><br>Coba kata kunci lain atau hapus beberapa filter.</p>' +
        '<a href="' + ROOT + (LOGGED_IN ? 'browse-in.html' : 'browse.html') + '" class="btn btn-outline btn-sm">Reset filter</a></div>');
    }
  }

  /* ---------- LoopGuide di browser ---------- */
  var FAQ = {
    payment_rejected: 'Kalau bukti transferku ditolak, buka halaman transaksi. Alasan penolakan dari penjual tertulis di sana. Kamu bisa upload ulang bukti yang benar, membatalkan transaksi, atau membuat laporan ke admin jika merasa tidak adil.',
    voucher: 'Voucher didapat dari menukar Loop Points (100 poin = Rp5.000, 200 = Rp10.000, 400 = Rp20.000). Voucher hanya bisa dipakai di barang Jual yang penjualnya mencentang "Terima voucher". Potongan maksimal 50% harga, dan jika transaksi batal voucher kembali aktif.',
    points: 'Loop Points didapat saat transaksi selesai: donasi +20, jual-beli +10 untuk kedua pihak, pinjaman kembali tepat waktu +10 untuk kedua pihak, memberi review +5. Maksimal 50 poin per hari.',
    borrow: 'Untuk meminjam: buka barang bertipe Pinjam, pilih tanggal kembali (tidak boleh melebihi durasi maksimal dari pemilik), lalu kirim request. Setelah disetujui, ambil barangnya dan tekan "Barang sudah diterima". Saat mengembalikan, tekan "Sudah dikembalikan", lalu pemilik mengonfirmasi.',
    cod: 'COD artinya bayar tunai saat ketemuan. Pilih COD di halaman transaksi, bayar di lokasi ketemuan, lalu penjual mengonfirmasi uang diterima. Setelah barang di tanganmu, tekan "Barang sudah diterima".',
    report: 'Kalau ada masalah (barang tidak sesuai, tidak datang, masalah bayar), buka listing atau transaksinya lalu tekan "Laporkan". Admin akan meninjau dan bisa menonaktifkan listing atau menangguhkan akun.',
    cancel: 'Peminta bisa membatalkan transaksi selama pembayaran belum dikirim atau barang belum diserahkan. Penjual boleh membatalkan jika pembeli tidak membayar dalam 3 hari. Setelah batal, barang tersedia lagi.',
    bank: 'Info rekening diisi di menu Profil. Nomor rekeningmu hanya terlihat oleh pembeli yang request-nya sudah kamu setujui, tidak di listing publik.',
    review: 'Rating bisa diberikan kedua pihak setelah transaksi selesai, maksimal 7 hari. Setiap review memberi +5 poin dan membentuk reputasi di profil.',
    sell: 'Untuk menawarkan barang, tekan "Tawarkan barang", pilih Jual/Donasi/Pinjamkan, isi judul, kategori, deskripsi, lokasi, dan foto. Request yang masuk muncul di menu Request.'
  };
  var FAQ_WORDS = [['payment_rejected', ['ditolak', 'tolak']], ['voucher', ['voucher']], ['points', ['poin', 'point']], ['cod', ['cod', 'tunai', 'cash']],
    ['report', ['lapor', 'penipu', 'tidak datang', 'gak datang']], ['cancel', ['batal', 'cancel']], ['bank', ['rekening']],
    ['review', ['rating', 'review', 'ulasan']], ['sell', ['jual barang', 'menawarkan', 'upload barang', 'pasang iklan', 'tawarkan']],
    ['borrow', ['cara pinjam', 'cara meminjam', 'gimana pinjam', 'bagaimana pinjam']]];
  var CATS = { Books: ['buku', 'textbook', 'modul', 'novel', 'diktat'], Calculators: ['kalkulator', 'calculator', 'casio'],
    Stationery: ['pulpen', 'pensil', 'penggaris', 'alat tulis', 'drawing pen', 'spidol', 'jangka'], 'Academic Equipment': ['jas lab', 'praktikum', 'lab', 'mikroskop'],
    Electronics: ['laptop', 'mouse', 'keyboard', 'headphone', 'charger', 'lampu', 'elektronik', 'flashdisk', 'ipad', 'tablet'],
    Furniture: ['meja', 'kursi', 'rak', 'kasur', 'lemari', 'perabot'], Clothes: ['baju', 'kemeja', 'kaos', 'jaket', 'hoodie', 'batik', 'almamater', 'pakaian'],
    'Bags & Accessories': ['tas', 'ransel', 'backpack', 'dompet'] };
  var CAT_LABEL = { Books: 'buku', Calculators: 'kalkulator', Stationery: 'alat tulis', 'Academic Equipment': 'perlengkapan akademik', Electronics: 'elektronik',
    Furniture: 'perabot kos', Clothes: 'pakaian', 'Bags & Accessories': 'tas & aksesori' };
  var STOP = 'ada yang aku saya mau cari carikan butuh dong nih gak tidak untuk buat dan atau di bawah dibawah ribu rb harga murah gratis donasi pinjam minjem meminjam beli kak barang apa ini itu dengan yg mana maks maksimal kurang dari budget tolong please kah punya jual bekas masih bisa boleh bagus sewa free semester kuliah'.split(' ');

  function parse(text) {
    var t = text.toLowerCase();
    var r = { intent: 'search', keyword: '', type: '', max: 0, cat: '', faq: '' };
    var isQ = /\b(bagaimana|gimana|cara|kenapa|kalau|kalo|apa itu|apakah|bisakah|gmn)\b/.test(t);
    for (var i = 0; i < FAQ_WORDS.length; i++) {
      var topic = FAQ_WORDS[i][0], words = FAQ_WORDS[i][1];
      for (var j = 0; j < words.length; j++) {
        if (t.indexOf(words[j]) !== -1 && (isQ || ['payment_rejected', 'voucher', 'points', 'report'].indexOf(topic) !== -1)) { r.intent = 'faq'; r.faq = topic; return r; }
      }
    }
    if (/\b(pinjam|minjem|meminjam|sewa)\b/.test(t)) r.type = 'borrow';
    else if (/\b(gratis|donasi|free)\b/.test(t)) r.type = 'donate';
    else if (/\b(beli|murah|harga|budget|bawah|maksimal|maks)\b/.test(t)) r.type = 'sell';
    var m = t.match(/(?:di ?bawah|kurang dari|maks(?:imal)?|budget|under|<)\s*(?:rp\.?\s*)?([\d.]+)\s*(rb|ribu|k|jt|juta)?/);
    if (m) { var n = parseFloat(m[1].replace(/\./g, '')); if (/^(rb|ribu|k)$/.test(m[2] || '')) n *= 1000; if (/^(jt|juta)$/.test(m[2] || '')) n *= 1e6; r.max = n; r.type = r.type || 'sell'; }
    var used = [];
    outer: for (var c in CATS) { for (var k = 0; k < CATS[c].length; k++) { if (new RegExp('\\b' + CATS[c][k] + '\\b').test(t)) { r.cat = c; used.push(CATS[c][k]); break outer; } } }
    var clean = t.replace(/[^a-z0-9\s]/g, ' ');
    used.forEach(function (u) { clean = clean.split(u).join(' '); });
    r.keyword = clean.split(/\s+/).filter(function (w) { return w.length >= 3 && STOP.indexOf(w) === -1 && !/^\d+(rb|k|jt)?$/.test(w); }).slice(0, 2).join(' ');
    return r;
  }
  function search(p) {
    return DATA.filter(function (l) {
      if (l.owner === ME) return false;
      if (p.type && l.type !== p.type) return false;
      if (p.max && l.price > p.max) return false;
      if (p.cat && l.catname !== p.cat) return false;
      if (p.keyword) {
        var hay = (l.title + ' ' + l.desc).toLowerCase();
        if (!p.keyword.split(' ').some(function (w) { return hay.indexOf(w) !== -1; })) return false;
      }
      return true;
    }).sort(function (a, b) { return a.price - b.price; }).slice(0, 4);
  }
  function answer(text) {
    var p = parse(text);
    if (p.intent === 'faq') return '<p>' + esc(FAQ[p.faq]) + '</p>';
    var found = search(p), relaxed = false;
    if (!found.length && p.keyword && (p.cat || p.type)) { found = search(Object.assign({}, p, { keyword: '' })); relaxed = !!found.length; }
    if (!found.length && p.cat) { found = search(Object.assign({}, p, { keyword: '', type: '', max: 0 })); relaxed = !!found.length; }
    var u = [];
    if (p.cat) u.push(CAT_LABEL[p.cat]);
    if (p.keyword) u.push('"' + p.keyword + '"');
    if (p.type) u.push({ sell: 'dijual', donate: 'gratis (donasi)', borrow: 'bisa dipinjam' }[p.type]);
    if (p.max) u.push('maks. ' + rupiah(p.max));
    var html = '<p>' + esc(u.length ? 'Aku mencari: ' + u.join(', ') + '.' : 'Aku mencari dari semua barang yang tersedia.') + '</p>';
    if (!found.length) return html + '<p>Belum ada barang yang cocok. Coba kata lain, atau buka <a href="' + ROOT + 'browse-in.html">pencarian dengan filter</a>.</p>';
    html += '<p>' + (relaxed ? 'Tidak ada yang persis sama, tapi ini yang mirip:' : 'Aku menemukan ' + found.length + ' barang:') + '</p>';
    found.forEach(function (l) {
      html += '<a class="mini-listing" href="' + ROOT + pageFor('listing-' + l.id) + '"><span class="mini-thumb">' + fixLinks(l.thumb) + '</span><span><strong>' + esc(l.title) +
        '</strong><span class="muted small">' + (l.type === 'sell' ? rupiah(l.price) : l.type === 'donate' ? 'Gratis' : 'Pinjam gratis') + ' · ' + esc(l.loc) + '</span></span></a>';
    });
    return html;
  }
  window.sendGuide = function () {
    var input = document.getElementById('guideInput');
    var text = input ? input.value.trim() : '';
    if (!text) return false;
    var body = document.getElementById('chatBody');
    function bubble(type, html) { var b = document.createElement('div'); b.className = 'msg ' + type; b.innerHTML = html; body.appendChild(b); body.scrollTop = body.scrollHeight; return b; }
    bubble('user', esc(text));
    input.value = '';
    var wait = bubble('bot typing', 'Sedang mencari...');
    setTimeout(function () { wait.className = 'msg bot'; wait.innerHTML = answer(text); body.scrollTop = body.scrollHeight; }, 650);
    return false;
  };
  window.askGuide = function (text) { var i = document.getElementById('guideInput'); if (i) i.value = text; return window.sendGuide(); };

  function cleanup() {
    // buang catatan khusus versi PHP
    document.querySelectorAll('p.small.muted').forEach(function (p) { if (/Mode tanpa AI/.test(p.textContent)) p.remove(); });
  }

  showFlash();
  browseFilter();
  cleanup();
})();
