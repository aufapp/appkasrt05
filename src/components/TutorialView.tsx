import { useState } from 'react';
import { Check, Copy, ArrowRight } from 'lucide-react';

interface TutorialViewProps {
  onOpenEditor: () => void;
}

const STANDALONE_FIREBASE_SCRIPT = `<!-- index.html — Contoh Script Mandiri HTML + CSS + JavaScript + Firebase v11 -->
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CMS Halaman Dinamis Firebase</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 0; color: #0f172a; background: #f8fafc; }
    header { display: flex; justify-content: space-between; align-items: center; padding: 14px 24px; background: #fff; border-bottom: 1px solid #e2e8f0; }
    nav { display: flex; gap: 16px; }
    nav button { background: none; border: 0; font-weight: 600; cursor: pointer; color: #475569; }
    nav button.active { color: #1d4ed8; }
    main { max-width: 960px; margin: 32px auto; padding: 0 24px; }
    iframe.full { width: 100%; height: calc(100vh - 60px); border: 0; }
  </style>
</head>
<body>
  <header>
    <strong>Situs Dinamis</strong>
    <nav id="menu"></nav>
  </header>
  <div id="content"></div>

  <script type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
    import { getFirestore, collection, query, where, orderBy, getDocs } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

    const firebaseConfig = {
      apiKey: 'GANTI_DENGAN_API_KEY_ANDA',
      authDomain: 'PROYEK_ANDA.firebaseapp.com',
      projectId: 'PROYEK_ANDA',
    };

    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);

    async function muatHalaman() {
      const q = query(
        collection(db, 'pages'),
        where('status', '==', 'published'),
        orderBy('orderIndex', 'asc')
      );
      const snap = await getDocs(q);
      const pages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const menu = document.getElementById('menu');
      menu.innerHTML = '';

      pages.forEach((page, i) => {
        const btn = document.createElement('button');
        btn.textContent = page.navLabel || page.title;
        btn.onclick = () => tampilkan(page, btn);
        menu.appendChild(btn);
        if (i === 0) tampilkan(page, btn);
      });
    }

    function tampilkan(page, activeBtn) {
      document.querySelectorAll('#menu button').forEach((b) => b.classList.remove('active'));
      activeBtn.classList.add('active');
      const container = document.getElementById('content');
      if (page.pageType === 'iframe') {
        const frame = document.createElement('iframe');
        frame.className = 'full';
        frame.sandbox = 'allow-scripts allow-forms allow-same-origin';
        if (page.iframeMode === 'srcdoc') {
          frame.srcdoc = page.iframeCode;
        } else {
          frame.src = page.iframeUrl;
        }
        container.replaceChildren(frame);
      } else {
        const main = document.createElement('main');
        const h1 = document.createElement('h1');
        h1.textContent = page.title;
        const p = document.createElement('p');
        p.textContent = page.seoDescription || '';
        main.append(h1, p);
        container.replaceChildren(main);
      }
    }

    muatHalaman();
  </script>
</body>
</html>`;

export function TutorialView({ onOpenEditor }: TutorialViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(STANDALONE_FIREBASE_SCRIPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="min-h-[calc(100vh-61px)] bg-white py-12 md:py-16 px-6">
      <div className="max-w-4xl mx-auto">
        <header className="pb-10 border-b border-slate-200">
          <h1
            className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            Panduan Lengkap Penggunaan LamanCMS
          </h1>
          <p className="mt-4 text-base text-slate-600 max-w-2xl leading-relaxed">
            Ikuti langkah-langkah berikut untuk membuat halaman dinamis, mengatur urutan navigasi
            dengan drag-and-drop, memasang iframe layar penuh, hingga mengekspor kode HTML, CSS,
            dan JavaScript mandiri.
          </p>
          <button
            type="button"
            onClick={onOpenEditor}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors"
          >
            Buka Editor CMS
            <ArrowRight className="w-4 h-4" />
          </button>
        </header>

        <div className="divide-y divide-slate-200">
          {/* Chapter 1 */}
          <section className="py-10 space-y-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              01. Mulai Cepat dalam 3 Langkah
            </h2>
            <ol className="space-y-3 text-[15px] text-slate-600 leading-relaxed list-decimal list-inside">
              <li>
                Klik tombol <strong className="text-slate-900">Masuk Google</strong> di kanan atas
                untuk menghubungkan akun Anda dengan database Firebase Firestore. (Anda juga tetap
                bisa mencoba seluruh fitur secara lokal sebelum masuk.)
              </li>
              <li>
                Buka tab <strong className="text-slate-900">Editor CMS</strong> lalu klik{' '}
                <strong className="text-slate-900">Muat Template Awal</strong>. Sistem otomatis
                membuat 3 halaman contoh: <em>Beranda</em>, <em>Tentang Kami</em>, dan{' '}
                <em>Demo iFrame Penuh</em>.
              </li>
              <li>
                Tekan tombol <strong className="text-slate-900">Simpan</strong> setelah mengubah isi
                blok atau pengaturan halaman agar perubahan tersimpan permanen di Firebase dan tampil
                pada tab <strong className="text-slate-900">Situs</strong>.
              </li>
            </ol>
          </section>

          {/* Chapter 2 */}
          <section className="py-10 space-y-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              02. Menambah & Mengurutkan Halaman Dinamis (Drag-and-Drop)
            </h2>
            <p className="text-[15px] text-slate-600 leading-relaxed max-w-[68ch]">
              Pada bilah kiri Editor CMS, klik <strong className="text-slate-900">Tambah Halaman Baru</strong>{' '}
              lalu pilih salah satu tipe halaman:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
                  Halaman Blok (Page Builder)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Cocok untuk beranda, profil usaha, artikel, atau halaman kampanye. Tambah blok
                  seperti Hero Banner, Teks, Gambar, Grid Kartu, HTML/CSS kustom, Embed iFrame, dan
                  Pita Ajakan.
                </p>
              </div>
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
                  Halaman iFrame Full Page
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Menampilkan aplikasi web lain atau skrip HTML/CSS/JavaScript mandiri secara penuh
                  di layar pengunjung, lengkap dengan tombol muat ulang dan mode layar penuh.
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Untuk mengubah urutan menu navigasi situs, tahan dan seret ikon enam titik di sisi kiri
              nama halaman ke atas atau bawah. Urutan baru langsung tersimpan ke Firebase secara
              massal dalam satu transaksi.
            </p>
          </section>

          {/* Chapter 3 */}
          <section className="py-10 space-y-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              03. Menggunakan Blok HTML/CSS & Drag-and-Drop Konten
            </h2>
            <ul className="space-y-2.5 text-[15px] text-slate-600 leading-relaxed list-disc list-inside">
              <li>
                Klik jenis blok di bilah atas kanvas untuk menambahkannya ke bagian bawah halaman.
              </li>
              <li>
                Seret pegangan di kiri atas setiap blok untuk menyusun ulang posisi vertikalnya.
              </li>
              <li>
                Gunakan tombol <strong className="text-slate-900">Duplikat</strong> untuk menggandakan
                blok dengan cepat, atau <strong className="text-slate-900">Hapus</strong> untuk
                membuangnya.
              </li>
              <li>
                Pada blok <strong className="text-slate-900">HTML & CSS</strong>, kode HTML disanitasi
                otomatis dan CSS Anda dibatasi hanya berlaku di dalam blok tersebut agar tidak
                mengganggu tata letak navigasi utama.
              </li>
            </ul>
          </section>

          {/* Chapter 4 */}
          <section className="py-10 space-y-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              04. Memasang iFrame Full Page (URL vs Kode Sandbox)
            </h2>
            <div className="space-y-3 text-[15px] text-slate-600 leading-relaxed">
              <p>
                <strong className="text-slate-900">Mode URL Eksternal:</strong> Masukkan tautan{' '}
                <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">
                  https://...
                </code>{' '}
                dari layanan yang mengizinkan embed (contoh: OpenStreetMap, formulir online,
                dashboard publik, atau aplikasi web milik Anda sendiri). Bila situs target mengirim
                header <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">X-Frame-Options: DENY</code>,
                browser akan menolak menampilkannya demi keamanan.
              </p>
              <p>
                <strong className="text-slate-900">Mode Kode HTML/CSS/JS Mandiri:</strong> Tempel
                dokumen HTML lengkap beserta tag <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">&lt;style&gt;</code>{' '}
                dan <code className="font-mono text-sm bg-slate-100 px-1.5 py-0.5 rounded">&lt;script&gt;</code>.
                Kode akan dijalankan secara aman di dalam iframe terisolasi sehingga fitur
                JavaScript interaktif (seperti kalkulator, kuis, atau animasi) bekerja penuh tanpa
                mengakses data login CMS.
              </p>
            </div>
          </section>

          {/* Chapter 5 */}
          <section className="py-10 space-y-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              05. Struktur Database Firebase Firestore
            </h2>
            <p className="text-[15px] text-slate-600 leading-relaxed">
              Aplikasi ini menggunakan 4 koleksi utama yang dilindungi aturan keamanan zero-trust:
            </p>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                  <tr>
                    <th className="px-4 py-3">Koleksi Firestore</th>
                    <th className="px-4 py-3">Isi Data</th>
                    <th className="px-4 py-3">Aturan Akses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-600">
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs text-slate-900">sites/&#123;siteId&#125;</td>
                    <td className="px-4 py-3">Nama situs, tagline, warna aksen, CSS global, footer</td>
                    <td className="px-4 py-3">Publik jika visibility = public; edit hanya pemilik</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs text-slate-900">pages/&#123;pageId&#125;</td>
                    <td className="px-4 py-3">Judul, slug, urutan menu, status, mode & sumber iframe</td>
                    <td className="px-4 py-3">Publik jika status = published; edit hanya pemilik</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs text-slate-900">
                      pages/&#123;pageId&#125;/blocks/&#123;blockId&#125;
                    </td>
                    <td className="px-4 py-3">Tipe blok, teks, gambar, kartu, HTML/CSS kustom</td>
                    <td className="px-4 py-3">Mengikuti status halaman induk; edit hanya pemilik</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs text-slate-900">users/&#123;userId&#125;</td>
                    <td className="px-4 py-3">Profil privat akun pengelola CMS</td>
                    <td className="px-4 py-3">Hanya pemilik akun atau admin terverifikasi</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Chapter 6 */}
          <section className="py-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  06. Contoh Script Mandiri (HTML, CSS, JS & Firebase)
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Gunakan contoh berikut bila Anda ingin memasang pembaca halaman dinamis Firebase di
                  file HTML statis terpisah. Untuk hasil situs siap pakai tanpa database, klik menu{' '}
                  <strong className="text-slate-900">Ekspor</strong> di bilah atas.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? 'Kode Tersalin' : 'Salin Script'}
              </button>
            </div>

            <div className="rounded-xl overflow-hidden bg-[#0F172A] border border-slate-800">
              <pre className="p-5 text-xs font-mono text-slate-200 leading-relaxed overflow-x-auto panel-scroll">
                {STANDALONE_FIREBASE_SCRIPT}
              </pre>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
