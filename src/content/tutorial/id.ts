import type { TutorialContent } from "./types";

export const tutorialId: TutorialContent = {
  title: "Cara pakai tool ini",
  intro:
    "Ditulis untuk yang belum pernah pegang API key sama sekali. Ikuti dari atas ke bawah, sekitar lima belas menit kamu sudah punya dua key-nya plus hasil riset pertama.",
  contentsLabel: "Isi halaman ini",

  sections: [
    {
      id: "what",
      title: "Tool ini sebenarnya ngapain",
      blocks: [
        {
          kind: "p",
          text: "Kamu kasih satu keyword. Sebelum menulis apa pun, tool ini pergi membaca sepuluh halaman yang sudah menang di Google untuk keyword itu, lalu menilai jenis halamannya apa.",
        },
        {
          kind: "p",
          text: "Bagian terakhir itu intinya. Kalau kamu berniat menulis artikel tapi ternyata Google cuma memenangkan direktori dan situs booking untuk keyword itu, artikel kamu bakal kalah sebagus apa pun tulisannya. Tool ini memberi tahu itu sebelum kamu habis satu sore menulis.",
        },
        { kind: "steps", items: [
          "Kamu isi keyword, negara, content type yang mau dibuat, dan bahasa.",
          "Tool mengambil sepuluh hasil organik teratas untuk keyword itu di negara tersebut.",
          "Tiap halaman dibuka dan dibaca.",
          "Tiap halaman dinilai jenisnya: artikel, direktori, forum, video, dan seterusnya.",
          "Dihitung seberapa cocok format pilihan kamu dengan kumpulan hasil itu.",
          "Prosesnya berhenti dan skornya ditampilkan. Kamu yang memutuskan lanjut atau tidak.",
          "Kalau lanjut, dibuatkan brief, lalu outline, lalu draft, lalu draft-nya diaudit dan yang bermasalah diperbaiki.",
        ]},
        {
          kind: "p",
          text: "Yang tidak dilakukan: tidak menerbitkan ke mana pun, tidak memantau ranking dari waktu ke waktu, dan tidak menjual angka volume pencarian. Tugasnya membaca apa yang sedang menang sekarang, lalu membantu kamu menulis yang lebih baik dari itu.",
        },
      ],
    },

    {
      id: "before-you-start",
      title: "Yang perlu disiapkan dulu",
      blocks: [
        {
          kind: "p",
          text: "Dua API key. Dua-duanya ada versi gratis dan tidak ada yang minta kartu kredit. API key itu ibaratnya password panjang yang mengizinkan tool ini bicara ke layanan lain atas nama kamu.",
        },
        {
          kind: "table",
          head: ["Key", "Fungsinya", "Biaya"],
          rows: [
            ["Serper", "Mengambil hasil Google untuk keyword kamu", "2.500 pencarian gratis"],
            ["NVIDIA", "Menjalankan AI yang membaca, menganalisa dan menulis", "Ada tier gratis, tanpa kartu"],
          ],
        },
        {
          kind: "note",
          tone: "positive",
          text: "Key-nya milik kamu sendiri. Disimpan terenkripsi menempel di akun kamu, dipakai hanya untuk job kamu, dan tidak pernah ditampilkan lagi ke kamu maupun ke siapa pun setelah disimpan. Orang lain tidak bisa memakai jatah kamu, dan kamu tidak bisa memakai jatah orang lain.",
        },
      ],
    },

    {
      id: "serper-key",
      title: "Cara dapat key Serper",
      blocks: [
        {
          kind: "p",
          text: "Ini yang mengambil hasil Google, dan ada baiknya tahu kenapa dia dibutuhkan sama sekali. Google tidak bisa dibaca langsung oleh program: sekarang dia butuh JavaScript, jadi permintaan biasa cuma dapat halaman kosong tanpa hasil. Alternatif gratisnya juga tidak jalan. Bing sengaja mengirim hasil sampah ke apa pun yang bukan browser, dan di sebagian besar koneksi Indonesia DuckDuckGo dicegat Internet Positif jadi permintaannya tidak pernah sampai. Serper adalah layanan yang melakukan pengambilan itu dengan benar lalu mengembalikan hasil yang bersih.",
        },
        { kind: "steps", items: [
          "Buka serper.dev lalu tekan Sign up.",
          "Masuk pakai akun Google. Tidak ada formulir yang harus diisi.",
          "Dashboard-nya terbuka dan API key kamu sudah kelihatan di bagian atas.",
          "Klik untuk menyalinnya.",
        ]},
        {
          kind: "p",
          text: "Buka {serper} di tab baru dan kerjakan sekarang.",
          links: { serper: { href: "https://serper.dev", label: "serper.dev", external: true } },
        },
        {
          kind: "p",
          text: "Jatahnya 2.500 pencarian gratis. Satu job riset memakai satu jatah, jadi ada 2.500 keyword sebelum kamu perlu memikirkan bayar.",
        },
      ],
    },

    {
      id: "nvidia-key",
      title: "Cara dapat key NVIDIA",
      blocks: [
        {
          kind: "p",
          text: "Yang ini menjalankan AI-nya: membaca halaman kompetitor, menyimpulkan intent di baliknya, lalu menulis brief, outline dan draft kamu.",
        },
        { kind: "steps", items: [
          "Buka build.nvidia.com.",
          "Tekan Login di kanan atas, buat akun, atau masuk pakai Google.",
          "Pilih model mana saja dari katalognya, misalnya Nemotron.",
          "Di halaman model itu tekan Get API Key, lalu Generate Key.",
          "Salin key-nya. Diawali nvapi- dan cuma ditampilkan sekali, jadi langsung simpan di tempat aman.",
        ]},
        {
          kind: "p",
          text: "Buka {nvidia} di tab baru.",
          links: {
            nvidia: { href: "https://build.nvidia.com/", label: "build.nvidia.com", external: true },
          },
        },
        {
          kind: "video",
          url: "https://www.youtube.com/watch?v=_WwNcwrp8sM",
          title: "Video panduan mengambil key NVIDIA",
          note: "Videonya berbahasa Inggris. Langkah tertulis di atas isinya sama persis, jadi kamu tidak wajib menontonnya.",
          action: "Tonton di YouTube",
        },
        {
          kind: "note",
          tone: "caution",
          text: "Tier gratisnya cuma mengizinkan satu permintaan dalam satu waktu. Begitu tool mengirim yang kedua, permintaannya ditolak dengan kode 429, artinya terlalu banyak permintaan. Ini normal dan memang begitu. Tool-nya mengantre dan mencoba lagi sendiri, bukan langsung gagal, makanya sebagian tahap diam selama satu dua menit.",
        },
      ],
    },

    {
      id: "paste-keys",
      title: "Key-nya ditaruh di mana",
      blocks: [
        {
          kind: "p",
          text: "Buka {settings}. Kedua key masuk di halaman yang sama itu.",
          links: { settings: { href: "/settings", label: "Pengaturan" } },
        },
        {
          kind: "table",
          head: ["Key kamu", "Ditaruh di mana"],
          rows: [
            ["Key Serper", "Di bagian SERP provider, kolom Serper.dev API key"],
            ["Key NVIDIA", "Di bagian AI provider, pilih OpenAI-compatible endpoint, pilih preset NVIDIA NIM, lalu tempel di kolom API key"],
          ],
        },
        {
          kind: "p",
          text: "Tekan Save, lalu tekan Test connection dan tunggu. Tier gratis bisa butuh sampai satu menit untuk menjawab yang pertama kali, jadi diamnya bukan berarti gagal. Kalau berhasil muncul baris hijau yang menyebut nama model yang menjawab.",
        },
        {
          kind: "note",
          tone: "caution",
          text: "Preset NVIDIA sudah mengisi base URL dan modelnya untuk kamu. Kalau suatu saat kamu mengetik base URL sendiri, akhirannya harus /v1, karena sisa alamatnya ditambahkan sendiri oleh tool.",
        },
      ],
    },

    {
      id: "models",
      title: "Model mana yang dipakai",
      blocks: [
        {
          kind: "p",
          text: "Preset-nya sudah memilih yang tepat. Bagian ini menjelaskan alasannya, kalau-kalau kamu tergoda menggantinya.",
        },
        {
          kind: "table",
          head: ["Model", "Kecepatan", "Dipakai untuk"],
          rows: [
            ["nvidia/nemotron-3.5-lightning-30b-a3b", "Beberapa detik", "Klasifikasi halaman dan membaca kompetitor"],
            ["nvidia/nemotron-3-super-120b-a12b", "Beberapa detik", "Brief, outline dan penulisan"],
            ["moonshotai/kimi-k3", "Sekitar dua menit per panggilan", "Tersedia, tapi dibatasi ketat"],
          ],
        },
        {
          kind: "p",
          text: "Kimi K3 tulisannya lebih bagus. Sayangnya di paket gratis dia dibatasi sampai tidak praktis dipakai: hampir selalu langsung ditolak dan tiap panggilan mengantre sekitar dua menit. Job yang sembilan menit di Nemotron bisa jadi lebih dari sejam di Kimi. Mulai dari preset dulu.",
        },
        {
          kind: "note",
          tone: "caution",
          text: "Model gratis ini bahasa Indonesianya cukup layak, tapi masih suka salah di level kata. Baca dulu hasilnya sebelum diterbitkan. Struktur, tabel dan FAQ-nya biasanya benar; pilihan katanya kadang tidak.",
        },
      ],
    },

    {
      id: "first-job",
      title: "Menjalankan job pertama",
      blocks: [
        {
          kind: "p",
          text: "Masuk ke halaman awal lalu isi lima hal.",
        },
        {
          kind: "definitions",
          items: [
            { term: "Target keyword", detail: "Yang benar-benar diketik orang di Google. Pakai frasa asli, bukan satu kata yang terlalu umum." },
            { term: "Target negara", detail: "Google mana yang dibaca. Hasil untuk Indonesia dan untuk Amerika itu halaman yang sama sekali berbeda." },
            { term: "Bahasa konten", detail: "Bahasa untuk konten yang akan ditulis. Ini terpisah dari bahasa tampilan tool-nya." },
            { term: "Content type", detail: "Jenis halaman yang mau kamu terbitkan: artikel, landing page, deskripsi YouTube, postingan forum, caption Instagram atau TikTok." },
            { term: "Sampai tahap mana", detail: "Di mana prosesnya berhenti. Kalau cuma butuh brief, minta brief saja, tidak perlu menunggu sampai draft." },
          ],
        },
        {
          kind: "p",
          text: "Tekan Analisa hasil pencarian. Halamannya menampilkan tiap tahap saat berjalan. Dia memperbarui dirinya sendiri, jadi tab-nya boleh ditutup dan dibuka lagi nanti; prosesnya tetap jalan di belakang.",
        },
      ],
    },

    {
      id: "reading-the-score",
      title: "Cara membaca skor kecocokan",
      blocks: [
        {
          kind: "p",
          text: "Angka inilah alasan tool ini dibuat, jadi sebaiknya dipahami betul.",
        },
        {
          kind: "p",
          text: "Tiap posisi di halaman pertama Google punya bobot tetap. Rank 1 bernilai 20 persen, menurun sampai rank 10 yang 2,5 persen. Kalau halaman di rank itu jenisnya sama dengan yang mau kamu buat, bobotnya ditambahkan. Kalau jenisnya beda, bobotnya dikurangi.",
        },
        {
          kind: "table",
          head: ["Rank", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
          rows: [["Bobot", "20%", "17,5%", "15%", "12,5%", "10%", "7,5%", "6,25%", "5%", "3,75%", "2,5%"]],
        },
        {
          kind: "p",
          text: "Jadi skornya bergerak dari minus 100 sampai plus 100. Contoh perhitungannya: kamu pilih Artikel, rank 1 sampai 5 berupa artikel, rank 6 forum, rank 7 sampai 10 direktori. Kamu dapat 20 plus 17,5 plus 15 plus 12,5 plus 10, lalu kehilangan 7,5 plus 6,25 plus 5 plus 3,75 plus 2,5. Hasilnya 75 dikurangi 25, jadi 50 persen.",
        },
        {
          kind: "p",
          text: "Tidak ada AI yang ikut menghitung itu. Rumusnya tetap, dan ditampilkan baris per baris supaya kamu bisa mengeceknya sendiri.",
        },
        {
          kind: "definitions",
          items: [
            { term: "Di atas 50", detail: "Google jelas memenangkan format kamu untuk keyword ini. Lanjut saja." },
            { term: "Antara 0 dan 50", detail: "Campuran. Lihat format apa yang direkomendasikan tool, dan lihat batang distribusinya. Sering kali content type lain justru lebih mudah dimenangkan." },
            { term: "Di bawah 0", detail: "Hasilnya sedang memberi tahu bahwa jenis halaman lain yang menang di sini. Tetap menulis format kamu berarti itu keputusan sadar, bukan kelalaian." },
          ],
        },
        {
          kind: "p",
          text: "Di bawah skor ada search intent dan user intent, lengkap dengan angka keyakinan yang menunjukkan seberapa seragam halaman-halaman yang ranking itu. Dari situ ketahuan apa yang sebenarnya ingin dicapai pembaca, dan itulah yang harus dijawab kontennya.",
        },
      ],
    },

    {
      id: "depth",
      title: "Tiap pilihan tahap dapat apa",
      blocks: [
        {
          kind: "table",
          head: ["Pilihan", "Yang didapat", "Perkiraan"],
          rows: [
            ["Brief saja", "Temuan dari kompetitor plus brief SEO lengkap", "Paling cepat"],
            ["Brief dan outline", "Ditambah outline per bagian", "Sedikit lebih lama"],
            ["Brief, outline dan draft", "Ditambah draft pertama, tanpa audit", "Lebih lama"],
            ["Konten penuh dengan SEO QA", "Semuanya, lalu draft diaudit dan diperbaiki", "Paling lama"],
          ],
        },
        {
          kind: "p",
          text: "Kamu tidak terkunci di satu pilihan. Berhenti di Brief saja, lihat hasilnya, dan kalau mau lanjut ada panel di halaman job yang menambahkan outline atau draft tanpa mengulang apa pun yang sudah jadi.",
        },
        {
          kind: "note",
          tone: "positive",
          text: "Melanjutkan memakai ulang yang sudah ada, termasuk bagian yang sudah kamu sunting sendiri. Hasil yang sudah kamu perbaiki tidak akan pernah ditimpa.",
        },
      ],
    },

    {
      id: "editing",
      title: "Menyunting dan menyimpan",
      blocks: [
        {
          kind: "p",
          text: "Semua hasil boleh kamu ubah. Brief dan outline disunting per kolom: tiap teks bisa ditulis ulang, tiap butir daftar bisa dihapus atau ditambah, dan urutan bagian di outline bisa digeser naik turun.",
        },
        {
          kind: "p",
          text: "Draft dan konten final terbuka di editor tulis, dengan title, meta title, meta description dan slug di kolom terpisah di atasnya.",
        },
        {
          kind: "p",
          text: "Bagian pentingnya: yang kamu simpan itulah yang dibaca tahap berikutnya. Kalau outline kamu perbaiki dulu lalu minta draft, draft-nya ditulis dari versi kamu, bukan versi model.",
        },
        {
          kind: "p",
          text: "Tombol salin di tiap hasil memberi format rapi yang langsung menempel benar di Google Docs, WordPress atau Notion, lengkap dengan heading dan tabelnya. Tombol hapus hanya membuang satu hasil, jadi menghapus draft tidak menghilangkan brief dan outline, dan kamu bisa menulis ulang tanpa riset ulang.",
        },
      ],
    },

    {
      id: "troubleshooting",
      title: "Kalau ada yang bermasalah",
      blocks: [
        {
          kind: "definitions",
          items: [
            {
              term: "Belum ada penyedia pencarian",
              detail: "Key Serper kamu belum ada atau belum tersimpan. Buka Pengaturan, tempel di kolom Serper.dev API key, lalu tekan Save. Atau buka bagian di halaman awal yang memungkinkan kamu menempel sendiri URL yang ranking.",
            },
            {
              term: "Belum ada penyedia AI",
              detail: "Key NVIDIA kamu belum ada. Buka Pengaturan, pilih OpenAI-compatible endpoint dengan preset NVIDIA, tempel key-nya, Save, lalu Test connection.",
            },
            {
              term: "Kena pembatasan, atau satu tahap diam berkali-kali menit",
              detail: "Itu tier gratis yang cuma mengizinkan satu permintaan sekaligus. Tool-nya menunggu dan mencoba lagi sendiri. Kalau muncul pesan bahwa modelnya dibatasi di paket ini, kembalikan model strateginya ke bawaan preset.",
            },
            {
              term: "Sebagian halaman tidak terbaca",
              detail: "Situs seperti TripAdvisor memblokir pembaca otomatis, dan sebagian situs membangun halamannya pakai JavaScript. Halaman itu tetap diklasifikasi dari listing pencariannya dan tetap ikut dihitung dalam skor, jadi angkanya tetap jujur. Kalau banyak yang gagal, key Firecrawl di Pengaturan bisa menolongnya.",
            },
            {
              term: "Jawabannya terpotong",
              detail: "Modelnya kehabisan ruang di tengah jawaban. Tool-nya mencoba ulang sendiri dengan jatah lebih besar. Kalau masih gagal, pilih content type yang lebih pendek atau tahap yang lebih dangkal.",
            },
            {
              term: "Server restart saat job berjalan",
              detail: "Job-nya berhenti di tengah jalan. Semua yang sudah selesai sebelum itu tetap disimpan, jadi tekan tombol lanjutkan dan prosesnya menyambung dari situ, bukan mengulang dari nol.",
            },
            {
              term: "Test connection meminta Workspace ID",
              detail: "Ini cuma terjadi pada key Anthropic tertentu, bukan key NVIDIA. Buka console Anthropic, masuk ke Settings lalu Workspaces, klik workspace kamu, dan salin id berawalan wrkspc- dari address bar.",
            },
          ],
        },
      ],
    },

    {
      id: "support",
      title: "Mendukung tool ini",
      blocks: [
        {
          kind: "p",
          text: "Tool ini gratis dan jalan pakai API key kamu sendiri, jadi pemakaian kamu tidak membebani biaya pembuatnya sama sekali. Kalau ini menghemat satu sore kerja kamu, ada dua cara untuk bilang terima kasih. Dua tautannya juga ada di bagian bawah tiap halaman.",
        },
      ],
    },
  ],
};
