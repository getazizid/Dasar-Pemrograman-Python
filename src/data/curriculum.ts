import { Chapter } from '../types';

export const CURRICULUM_DATA: Chapter[] = [
  {
    id: 1,
    title: 'Bab 1: Pengenalan Python, Variabel, Tipe Data, & Operator',
    shortTitle: '1. Dasar & Variabel',
    tagline: 'Fondasi awal sintaksis Python, wadah data, dan operator dasar',
    estimatedMinutes: 20,
    passingScore: 80, // 4 dari 5 benar (80%)
    description:
      'Pelajari dasar bahasa pemrograman Python yang digunakan dalam mata pelajaran Informatika SMAN 1 Batu, mulai dari cara membuat variabel, mengenal jenis tipe data, hingga menerapkan operator dasar.',
    sections: [
      {
        id: '1-1',
        title: '1. Pengantar Pemrograman Python di SMAN 1 Batu',
        badge: 'Pengantar',
        content: `Selamat datang di modul interaktif Informatika SMAN 1 Batu!
Python adalah bahasa pemrograman tingkat tinggi yang populer di dunia sains data, kecerdasan buatan (AI), dan pengembangan web karena sintaksnya sangat mirip dengan bahasa Inggris manusia yang ringkas dan mudah dipahami.

Dalam Python, kita tidak memerlukan titik koma (\`;\`) di ujung baris seperti bahasa C++ atau Java, dan kita tidak perlu mendeklarasikan tipe data variabel secara manual. Python menggunakan sistem **Dynamic Typing**.`,
        codeExamples: [
          {
            title: 'Sintaks Pertama: Mencetak Teks ke Layar',
            description: 'Fungsi print() digunakan untuk menampilkan teks atau hasil perhitungan ke layar konsol.',
            initialCode: `# Program Pertama Informatika SMAN 1 Batu
print("Halo Dunia!")
print("Selamat datang di SMAN 1 Batu")
print("Mata Pelajaran Informatika - Kelas X")`,
          },
        ],
        keyTakeaways: [
          'Python bersifat case-sensitive (huruf besar dan kecil dibedakan).',
          'Teks dalam Python diapit oleh tanda kutip tunggal (\') atau kutip ganda (").',
          'Komentar diawali dengan tanda pagar (#) dan tidak akan dieksekusi oleh komputer.',
        ],
      },
      {
        id: '1-2',
        title: '2. Variabel & Aturan Penamaan',
        badge: 'Variabel',
        content: `Variabel dapat diibaratkan seperti sebuah **kotak berlabel** di dalam memori komputer tempat kita menyimpan data atau nilai yang dapat diubah nilainya kapan saja.

**Aturan Penulisan Variabel di Python:**
1. Karakter pertama harus berupa huruf (a-z, A-Z) atau garis bawah (underscore \`_\`).
2. Tidak boleh diawali dengan angka (Contoh salah: \`1siswa\`).
3. Tidak boleh menggunakan spasi (Gunakan snake_case, contoh: \`nama_siswa\`).
4. Bersifat **case-sensitive** (\`Nilai\`, \`nilai\`, dan \`NILAI\` adalah 3 variabel yang berbeda).
5. Tidak boleh menggunakan kata kunci bawaan Python (seperti \`print\`, \`if\`, \`for\`, \`while\`).`,
        codeExamples: [
          {
            title: 'Membuat dan Menggunakan Variabel',
            description: 'Simpan nama siswa, kelas, dan umur ke dalam variabel lalu cetak nilainya.',
            initialCode: `# Mendefinisikan variabel siswa SMAN 1 Batu
nama_siswa = "Ahmad Fajar"
kelas = "X-7"
umur = 16

print("Nama Lengkap :", nama_siswa)
print("Kelas        :", kelas)
print("Umur         :", umur, "tahun")`,
          },
        ],
        keyTakeaways: [
          'Variabel dibuat otomatis saat pertama kali diberi nilai menggunakan tanda sama dengan (=).',
          'Tanda = adalah operator penugasan (assignment), bukan kesamaan matematika.',
        ],
      },
      {
        id: '1-3',
        title: '3. Empat Tipe Data Dasar Python',
        badge: 'Tipe Data',
        content: `Setiap data di Python memiliki tipe. Empat tipe data dasar yang paling sering digunakan adalah:
1. **Integer (\`int\`)**: Bilangan bulat positif atau negatif tanpa koma (Contoh: \`10\`, \`-5\`, \`0\`).
2. **Float (\`float\`)**: Bilangan pecahan atau desimal dengan tanda titik (Contoh: \`3.14\`, \`75.5\`, \`-0.5\`).
3. **String (\`str\`)**: Kumpulan karakter atau teks yang diapit tanda petik (Contoh: \`"Informatika"\`, \`'SMAN 1 Batu'\`).
4. **Boolean (\`bool\`)**: Nilai logika yang hanya memiliki dua kemungkinan: \`True\` (Benar) atau \`False\` (Salah). Huruf pertama wajib KAPITAL!

Kita bisa mengecek tipe data suatu nilai dengan fungsi bawaan \`type()\`.`,
        codeExamples: [
          {
            title: 'Mengecek Tipe Data dengan type()',
            description: 'Coba jalankan kode berikut untuk melihat tipe data masing-masing variabel.',
            initialCode: `angka_bulat = 25
nilai_ujian = 88.5
sekolah = "SMAN 1 Batu"
lulus_kkm = True

print(angka_bulat, type(angka_bulat))
print(nilai_ujian, type(nilai_ujian))
print(sekolah, type(sekolah))
print(lulus_kkm, type(lulus_kkm))`,
          },
        ],
        keyTakeaways: [
          'Tipe bool wajib diawali huruf kapital: True atau False.',
          'Angka di dalam tanda petik seperti "100" bertipe str (string), bukan integer!',
        ],
      },
      {
        id: '1-4',
        title: '4. Operator Dasar: Aritmatika & Perbandingan',
        badge: 'Operator',
        content: `Operator adalah simbol khusus untuk melakukan operasi pada nilai dan variabel:

**Operator Aritmatika:**
- Penjumlahan (\`+\`)
- Pengurangan (\`-\`)
- Perkalian (\`*\`)
- Pembagian riil (\`/\` menghasilkan float)
- Pembagian bulat (\`//\` membuang desimal)
- Modulus sisa bagi (\`%\`)
- Perpangkatan (\`**\`)

**Operator Perbandingan (Hasilnya selalu bertipe Boolean True/False):**
- Sama dengan (\`==\`)
- Tidak sama dengan (\`!=\`)
- Lebih besar (\`>\`) dan Lebih kecil (\`<\`)
- Lebih besar sama dengan (\`>=\`) dan Lebih kecil sama dengan (\`<=\`)`,
        codeExamples: [
          {
            title: 'Eksperimen Operator Aritmatika & Perbandingan',
            description: 'Perhatikan perbedaan pembagian riil (/) dengan pembagian bulat (//) dan sisa bagi (%).',
            initialCode: `a = 17
b = 5

print("Penjumlahan   17 + 5  =", a + b)
print("Pembagian Riil 17 / 5 =", a / b)
print("Pembagian Bulat 17 // 5 =", a // b)
print("Sisa Bagi (Modulus) 17 % 5 =", a % b)
print("Pangkat 5 kuadrat 5 ** 2 =", b ** 2)

# Perbandingan
print("Apakah 17 > 5 ? ", a > b)
print("Apakah 17 == 5 ?", a == b)`,
          },
        ],
        keyTakeaways: [
          'Pembagian tunggal (/) selalu menghasilkan tipe data float (contoh: 10 / 2 = 5.0).',
          'Simbol = adalah memasukkan nilai, sedangkan == adalah mengecek kesamaan.',
        ],
      },
    ],
    quiz: [
      {
        id: 101,
        question: 'Manakah penamaan variabel di bawah ini yang valid dan sesuai aturan di Python?',
        options: ['1_nilai_siswa', 'nilai siswa', 'nilai_siswa', 'class'],
        correctAnswer: 2,
        explanation:
          'Variabel "nilai_siswa" valid karena diawali huruf dan menggunakan underscore sebagai pengganti spasi. "1_nilai_siswa" salah karena diawali angka, "nilai siswa" salah karena memakai spasi, dan "class" adalah reserved keyword Python.',
      },
      {
        id: 102,
        question: 'Perhatikan kode berikut:\nx = "50"\ny = 25\nprint(type(x))\nApa tipe data dari variabel x?',
        codeSnippet: `x = "50"\ny = 25\nprint(type(x))`,
        options: ["<class 'int'>", "<class 'str'>", "<class 'float'>", "<class 'bool'>"],
        correctAnswer: 1,
        explanation:
          'Meskipun isinya angka 50, karena diapit oleh tanda petik ganda ("..."), tipe datanya adalah string (str).',
      },
      {
        id: 103,
        question: 'Berapakah output dari kode operasi pembagian bulat dan modulus berikut?\nprint(19 // 4, 19 % 4)',
        codeSnippet: `print(19 // 4, 19 % 4)`,
        options: ['4.75 3', '4 3', '5 4', '4 4'],
        correctAnswer: 1,
        explanation:
          '19 // 4 adalah pembagian bulat yang menghasilkan 4 (karena 4 * 4 = 16). Sisa baginya (19 % 4) adalah 19 - 16 = 3. Jadi outputnya adalah "4 3".',
      },
      {
        id: 104,
        question: 'Manakah nilai penulisan tipe data Boolean yang benar di Python?',
        options: ['true', 'TRUE', 'True', '"True"'],
        correctAnswer: 2,
        explanation:
          'Di Python, nilai Boolean hanya ada dua dan wajib berawalan huruf kapital: True dan False. "true" akan dianggap variabel yang belum didefinisikan, dan "True" dengan kutip adalah string.',
      },
      {
        id: 105,
        question: 'Apakah hasil evaluasi ekspresi perbandingan berikut di Python?\nprint(10 != 5)',
        codeSnippet: `print(10 != 5)`,
        options: ['True', 'False', 'None', 'Error'],
        correctAnswer: 0,
        explanation:
          'Operator != berarti "tidak sama dengan". Karena 10 memang tidak sama dengan 5, maka pernyataan tersebut bernilai True.',
      },
    ],
  },
  {
    id: 2,
    title: 'Bab 2: Operasi Matematika Dasar & Logika Pemrograman',
    shortTitle: '2. Matematika & Logika',
    tagline: 'Prioritas operator matematika (BODMAS) dan logika boolean komputer',
    estimatedMinutes: 25,
    passingScore: 80,
    description:
      'Kuasai cara komputer mengevaluasi urutan perhitungan matematika, hierarki tanda kurung, serta tabel kebenaran operator logika (AND, OR, NOT) yang menjadi fondasi pengambilan keputusan program.',
    sections: [
      {
        id: '2-1',
        title: '1. Urutan Hierarki Operator Matematika (PEMDAS / BODMAS)',
        badge: 'Prioritas Operator',
        content: `Komputer tidak menghitung matematika hanya dari kiri ke kanan. Python mengikuti aturan baku matematika internasional (PEMDAS/BODMAS):
1. **P**arentheses: Tanda kurung \`()\` (prioritas tertinggi)
2. **E**xponents: Perpangkatan \`**\`
3. **M**ultiplication & **D**ivision: Perkalian (\`*\`), Pembagian (\`/\`, \`//\`), dan Modulus (\`%\`) (dari kiri ke kanan)
4. **A**ddition & **S**ubtraction: Penjumlahan (\`+\`) dan Pengurangan (\`-\`) (dari kiri ke kanan)

*Tips Informatika:* Selalu gunakan tanda kurung \`()\` jika ingin suatu operasi dihitung terlebih dahulu, agar kode Anda jelas dan tidak menimbulkan 'bug' kalkulasi.`,
        codeExamples: [
          {
            title: 'Perbandingan Perhitungan dengan & Tanpa Kurung',
            description: 'Lihat bagaimana tanda kurung mengubah hasil kalkulasi secara dramatis.',
            initialCode: `# Tanpa kurung: 2 * 3 dihitung lebih dulu (hasil = 10 + 6 = 16)
hasil1 = 10 + 2 * 3

# Dengan kurung: (10 + 2) dihitung lebih dulu (hasil = 12 * 3 = 36)
hasil2 = (10 + 2) * 3

print("Hasil tanpa kurung 10 + 2 * 3  :", hasil1)
print("Hasil dengan kurung (10 + 2) * 3:", hasil2)`,
          },
        ],
        keyTakeaways: [
          'Operasi dalam kurung selalu dieksekusi lebih dulu.',
          'Perpangkatan (**) memiliki prioritas di atas perkalian dan pembagian.',
        ],
      },
      {
        id: '2-2',
        title: '2. Fungsi Matematika Bawaan (Built-in Math Functions)',
        badge: 'Fungsi Built-in',
        content: `Python menyediakan berbagai fungsi bawaan tanpa perlu mengimpor library luar:
- \`abs(x)\`: Menghasilkan nilai absolut / mutlak (selalu bernilai positif).
- \`round(x, n)\`: Membulatkan bilangan desimal ke n angka di belakang koma.
- \`pow(x, y)\`: Menghitung x pangkat y (sama seperti \`x ** y\`).
- \`max(a, b, c, ...)\`: Mengambil nilai terbesar dari sekumpulan angka.
- \`min(a, b, c, ...)\`: Mengambil nilai terkecil dari sekumpulan angka.`,
        codeExamples: [
          {
            title: 'Praktik Fungsi Matematika',
            description: 'Uji fungsi nilai mutlak, pembulatan, dan pencarian nilai ekstrim.',
            initialCode: `suhu_beku = -12.8
nilai_tugas = [75, 92, 60, 88, 95]

print("Nilai absolut dari -12.8 :", abs(suhu_beku))
print("Pembulatan 12.8          :", round(suhu_beku))
print("Nilai Informatika Tertinggi :", max(nilai_tugas))
print("Nilai Informatika Terendah  :", min(nilai_tugas))`,
          },
        ],
        keyTakeaways: [
          'round() sangat berguna saat menampilkan rata-rata nilai siswa yang berkoma panjang.',
          'max() dan min() dapat menerima banyak parameter atau satu list angka.',
        ],
      },
      {
        id: '2-3',
        title: '3. Operator Logika: AND, OR, NOT',
        badge: 'Logika Boolean',
        content: `Operator logika digunakan untuk menggabungkan dua atau lebih kondisi perbandingan:

1. **\`and\`**: Bernilai \`True\` HANYA JIKA **KEDUA** kondisi bernilai \`True\`.
   - \`True and True\` -> \`True\`
   - \`True and False\` -> \`False\`
2. **\`or\`**: Bernilai \`True\` JIKA **MINIMAL SALAH SATU** kondisi bernilai \`True\`.
   - \`True or False\` -> \`True\`
   - \`False or False\` -> \`False\`
3. **\`not\`**: Membalikkan nilai logika.
   - \`not True\` -> \`False\`
   - \`not False\` -> \`True\``,
        codeExamples: [
          {
            title: 'Simulasi Logika Kelulusan Siswa',
            description: 'Seorang siswa lulus jika nilai >= 75 DAN kehadiran >= 80%.',
            initialCode: `nilai = 82
kehadiran = 85

syarat_akademik = nilai >= 75
syarat_presensi = kehadiran >= 80

lulus = syarat_akademik and syarat_presensi

print("Syarat Akademik Terpenuhi :", syarat_akademik)
print("Syarat Presensi Terpenuhi :", syarat_presensi)
print("Status Kelulusan Siswa    :", lulus)`,
          },
        ],
        keyTakeaways: [
          'Pada "and", satu nilai False membuat seluruh ekspresi menjadi False.',
          'Pada "or", satu nilai True cukup membuat seluruh ekspresi menjadi True.',
          'Kombinasikan perbandingan dan logika untuk membangun sistem filter data.',
        ],
      },
    ],
    quiz: [
      {
        id: 201,
        question: 'Berapakah hasil dari evaluasi ekspresi aritmatika berikut?\nprint(5 + 3 * 2 ** 2)',
        codeSnippet: `print(5 + 3 * 2 ** 2)`,
        options: ['32', '17', '64', '26'],
        correctAnswer: 1,
        explanation:
          'Hierarki: 1. Pangkat: 2 ** 2 = 4. 2. Perkalian: 3 * 4 = 12. 3. Penjumlahan: 5 + 12 = 17. Jawaban yang tepat adalah 17.',
      },
      {
        id: 202,
        question: 'Diberikan kode:\na = True\nb = False\nprint((a or b) and (not b))\nApa output yang dihasilkan?',
        codeSnippet: `a = True\nb = False\nprint((a or b) and (not b))`,
        options: ['True', 'False', 'None', 'Error'],
        correctAnswer: 0,
        explanation:
          '(a or b) bernilai (True or False) = True. (not b) bernilai not False = True. Lalu True and True = True.',
      },
      {
        id: 203,
        question: 'Fungsi bawaan Python manakah yang digunakan untuk membulatkan bilangan pecahan ke angka terdekat?',
        options: ['ceil()', 'round()', 'floor()', 'truncate()'],
        correctAnswer: 1,
        explanation:
          'Fungsi round() adalah fungsi built-in Python standar untuk membulatkan angka pecahan ke bilangan bulat atau desimal tertentu.',
      },
      {
        id: 204,
        question:
          'Kondisi manakah yang paling tepat untuk memeriksa apakah nilai siswa x berada di antara 75 sampai 100 (inklusif)?',
        options: ['x >= 75 or x <= 100', 'x >= 75 and x <= 100', 'x > 75 and x < 100', '75 == x == 100'],
        correctAnswer: 1,
        explanation:
          'Untuk rentang inklusif, kedua syarat harus terpenuhi secara bersamaan, sehingga digunakan operator "and": x >= 75 and x <= 100 (atau di Python bisa ditulis 75 <= x <= 100).',
      },
      {
        id: 205,
        question: 'Berapakah output dari kode matematika berikut?\nprint(abs(-15) + pow(2, 3))',
        codeSnippet: `print(abs(-15) + pow(2, 3))`,
        options: ['21', '23', '7', '-7'],
        correctAnswer: 1,
        explanation:
          'abs(-15) menghasilkan 15. pow(2, 3) adalah 2 pangkat 3 = 8. Maka 15 + 8 = 23.',
      },
    ],
  },
  {
    id: 3,
    title: 'Bab 3: Percabangan (Branching) & Perulangan (Looping)',
    shortTitle: '3. Cabang & Perulangan',
    tagline: 'Kendali alur logika (if-elif-else) dan perulangan otomatis (for & while)',
    estimatedMinutes: 30,
    passingScore: 80,
    description:
      'Pelajari cara membuat program berpikir cerdas dengan percabangan kondisi if-elif-else serta menjalankan tugas berulang secara otomatis menggunakan loop for dan while.',
    sections: [
      {
        id: '3-1',
        title: '1. Percabangan: if, elif, dan else',
        badge: 'Percabangan',
        content: `Percabangan memungkinkan komputer memilih jalur instruksi yang akan dijalankan berdasarkan terpenuhi atau tidaknya suatu kondisi (True atau False).

**Aturan Penulisan di Python:**
1. Diakhiri dengan tanda titik dua (\`:\`) di akhir baris \`if\`, \`elif\`, atau \`else\`.
2. Blok kode di dalamnya **WAJIB menjorok ke dalam (indentasi)** sebanyak 4 spasi atau 1 tab.
3. Python tidak menggunakan kurung kurawal \`{}\` untuk membungkus blok kode.`,
        codeExamples: [
          {
            title: 'Penentuan Predikat Nilai Siswa SMAN 1 Batu',
            description: 'Uji sistem predikat nilai: A (>=90), B (>=80), C (>=70), selain itu D.',
            initialCode: `nilai_informatika = 86

if nilai_informatika >= 90:
    print("Predikat: A (Sangat Memuaskan)")
elif nilai_informatika >= 80:
    print("Predikat: B (Baik)")
elif nilai_informatika >= 70:
    print("Predikat: C (Cukup)")
else:
    print("Predikat: D (Perlu Bimbingan)")`,
          },
        ],
        keyTakeaways: [
          'Python mengecek kondisi dari atas ke bawah. Begitu ada kondisi True, blok tersebut dieksekusi dan pengecekan selesai.',
          'Indentasi adalah bagian sintaks wajib di Python, bukan sekadar kerapian.',
        ],
      },
      {
        id: '3-2',
        title: '2. Perulangan for dan Fungsi range()',
        badge: 'Loop for',
        content: `Perulangan \`for\` digunakan saat kita sudah mengetahui berapa kali suatu kode harus diulang, atau saat ingin menelusuri isi sekumpulan data satu per satu.

Fungsi \`range()\` menghasilkan deret angka:
- \`range(n)\`: Dari 0 hingga n-1. Contoh \`range(5)\` -> 0, 1, 2, 3, 4.
- \`range(start, stop)\`: Dari start hingga stop-1. Contoh \`range(1, 6)\` -> 1, 2, 3, 4, 5.
- \`range(start, stop, step)\`: Dengan kelipatan step. Contoh \`range(0, 10, 2)\` -> 0, 2, 4, 6, 8.`,
        codeExamples: [
          {
            title: 'Mencetak Deret Bilangan Ganjil',
            description: 'Mencetak angka ganjil dari 1 sampai 9 menggunakan step 2.',
            initialCode: `print("Deret Bilangan Ganjil:")
for i in range(1, 10, 2):
    print("Angka ke-", i)`,
          },
        ],
        keyTakeaways: [
          'Batas akhir (stop) pada range() tidak diikutsertakan (inklusif di awal, eksklusif di akhir).',
          'Variabel loop (misalnya i) akan berganti nilai otomatis di setiap putaran.',
        ],
      },
      {
        id: '3-3',
        title: '3. Perulangan while, Break, & Continue',
        badge: 'Loop while',
        content: `Perulangan \`while\` akan terus berjalan **selama kondisinya masih bernilai True**. Oleh karena itu, kita harus memastikan ada perubahan nilai variabel di dalam loop agar tidak terjadi *infinite loop* (perulangan tanpa henti).

**Kata Kunci Khusus Loop:**
- \`break\`: Menghentikan paksa dan langsung keluar dari perulangan.
- \`continue\`: Melewati sisa baris kode pada putaran saat ini dan langsung melompat ke putaran berikutnya.`,
        codeExamples: [
          {
            title: 'Hitung Mundur Roket dengan while & break',
            description: 'Hitung mundur dari 5 sampai 1, lalu roket meluncur.',
            initialCode: `hitung = 5

while hitung > 0:
    print("Peluncuran dalam:", hitung)
    hitung -= 1  # Kurangi nilai agar tidak infinite loop

print("ROKET MELUNCUR! 🚀")`,
          },
        ],
        keyTakeaways: [
          'Pastikan variabel pengendali diubah di dalam blok while (misal hitung -= 1).',
          'Gunakan break untuk keluar saat kondisi khusus darurat terpenuhi.',
        ],
      },
    ],
    quiz: [
      {
        id: 301,
        question: 'Mengapa Python menggunakan indentasi (spasi ke dalam)?',
        options: [
          'Hanya sebagai pemanis agar kode terlihat rapi',
          'Menentukan blok cakupan kode pengganti tanda kurung kurawal {}',
          'Sebagai pengganti tanda titik koma (;)',
          'Agar program berjalan lebih cepat',
        ],
        correctAnswer: 1,
        explanation:
          'Di Python, indentasi bersifat wajib dan fungsional. Indentasi menentukan hierarki blok kode percabangan, perulangan, dan fungsi yang menggantikan peran tanda kurung kurawal {} pada bahasa lain.',
      },
      {
        id: 302,
        question:
          'Berapakah angka terakhir yang akan dicetak oleh kode berikut?\nfor i in range(2, 8):\n    print(i)',
        codeSnippet: `for i in range(2, 8):\n    print(i)`,
        options: ['6', '7', '8', '9'],
        correctAnswer: 1,
        explanation:
          'Fungsi range(start, stop) berhenti sebelum mencapai angka stop. range(2, 8) menghasilkan 2, 3, 4, 5, 6, 7. Jadi angka terakhir yang dicetak adalah 7.',
      },
      {
        id: 303,
        question: 'Perhatikan kode berikut:\nx = 15\nif x < 10:\n    print("A")\nelif x < 20:\n    print("B")\nelse:\n    print("C")\nApa outputnya?',
        codeSnippet: `x = 15\nif x < 10:\n    print("A")\nelif x < 20:\n    print("B")\nelse:\n    print("C")`,
        options: ['A', 'B', 'C', 'B dan C'],
        correctAnswer: 1,
        explanation:
          'x bernilai 15. Kondisi pertama 15 < 10 bernilai False. Kondisi elif 15 < 20 bernilai True, maka "B" dicetak dan alur percabangan selesai.',
      },
      {
        id: 304,
        question: 'Apa fungsi dari pernyataan break dalam sebuah loop?',
        options: [
          'Melompati satu putaran ke putaran berikutnya',
          'Menghentikan seluruh perulangan seketika dan keluar dari loop',
          'Mengulang perulangan dari awal lagi',
          'Mempercepat kecepatan eksekusi program',
        ],
        correctAnswer: 1,
        explanation:
          'break digunakan untuk menghentikan loop sepenuhnya secara paksa tanpa menunggu kondisi normal berakhir.',
      },
      {
        id: 305,
        question: 'Berapa kali kata "Halo" akan dicetak pada kode berikut?\nk = 0\nwhile k < 3:\n    print("Halo")\n    k += 1',
        codeSnippet: `k = 0\nwhile k < 3:\n    print("Halo")\n    k += 1`,
        options: ['2 kali', '3 kali', '4 kali', 'Tak terhingga (infinite)'],
        correctAnswer: 1,
        explanation:
          'Pada k=0 (cetak ke-1, k jadi 1), k=1 (cetak ke-2, k jadi 2), k=2 (cetak ke-3, k jadi 3). Pada k=3, kondisi 3 < 3 bernilai False, loop berhenti. Total 3 kali.',
      },
    ],
  },
  {
    id: 4,
    title: 'Bab 4: Array atau List dalam Python',
    shortTitle: '4. Array & List Data',
    tagline: 'Menyimpan sekumpulan data terstruktur dalam satu variabel secara efisien',
    estimatedMinutes: 30,
    passingScore: 80,
    description:
      'Daripada membuat puluhan variabel terpisah untuk setiap siswa, pelajari struktur data List (Array di Python) untuk menyimpan, mengakses, menambah, memotong, dan mengolah sekumpulan data secara efisien.',
    sections: [
      {
        id: '4-1',
        title: '1. Mengapa Kita Membutuhkan List (Array)?',
        badge: 'Konsep List',
        content: `Bayangkan jika seorang guru di SMAN 1 Batu harus mencatat nilai 36 siswa dalam satu kelas:
Jika tanpa List, guru harus membuat 36 variabel: \`nilai1 = 80\`, \`nilai2 = 85\`, ..., \`nilai36 = 90\`. Ini sangat merepotkan dan tidak efisien!

Dengan **List**, kita cukup membuat satu variabel saja:
\`nilai_kelas = [80, 85, 92, 78, ..., 90]\`

**Ciri-ciri List di Python:**
1. Dibuat menggunakan kurung siku \`[ ... ]\`.
2. Setiap elemen dipisahkan dengan koma (\`,\`).
3. Bersifat **mutable** (isinya dapat ditambah, diubah, atau dihapus sewaktu-waktu).
4. Dapat menyimpan berbagai tipe data sekaligus (angka, teks, boolean).`,
        codeExamples: [
          {
            title: 'Membuat List Data Siswa SMAN 1 Batu',
            description: 'Membuat list nama siswa dan menampilkan jumlah elemennya dengan fungsi len().',
            initialCode: `# List nama siswa kelas Informatika SMAN 1 Batu
daftar_siswa = ["Budi", "Siti", "Dewi", "Rehan", "Zahra"]

print("Daftar Siswa   :", daftar_siswa)
print("Jumlah Siswa   :", len(daftar_siswa), "orang")
print("Tipe variabel  :", type(daftar_siswa))`,
          },
        ],
        keyTakeaways: [
          'List menghemat penulisan kode dan memudahkan pengolahan data dalam jumlah besar.',
          'Fungsi len(list) digunakan untuk mengetahui berapa banyak elemen di dalam list.',
        ],
      },
      {
        id: '4-2',
        title: '2. Indexing (Mengakses Elemen) & Slicing',
        badge: 'Akses Elemen',
        content: `Setiap elemen di dalam List memiliki nomor urut yang disebut **Index**:
- **Index Positif**: Dimulai dari angka **0** untuk elemen pertama, **1** untuk elemen kedua, dan seterusnya.
- **Index Negatif**: Dimulai dari **-1** untuk mengambil elemen paling terakhir dari belakang!

**Slicing (Memotong Sebagian List):**
Format: \`list[start:stop]\` (elemen index \`start\` diikutsertakan, \`stop\` tidak diikutsertakan).`,
        codeExamples: [
          {
            title: 'Akses Index Positif, Negatif, & Slicing',
            description: 'Coba jalankan untuk melihat cara mengambil elemen pertama, terakhir, dan rentang tengah.',
            initialCode: `hobi = ["Ngoding", "Robotika", "Desain", "Futsal", "Musik"]

print("Elemen Pertama (index 0)   :", hobi[0])
print("Elemen Terakhir (index -1) :", hobi[-1])
print("Elemen Kedua (index 1)     :", hobi[1])

# Slicing: ambil index 1 sampai 3 (index 4 tidak ikut)
print("Pilihan Tengah (1 sampai 3):", hobi[1:4])`,
          },
        ],
        keyTakeaways: [
          'Ingat selalu: Index di dunia komputer dimulai dari angka 0, bukan 1!',
          'Indeks -1 adalah jalan pintas praktis untuk mengambil data paling akhir tanpa perlu menghitung panjang list.',
        ],
      },
      {
        id: '4-3',
        title: '3. Memanipulasi List: append(), pop(), & Perulangan',
        badge: 'Operasi List',
        content: `Python menyediakan berbagai method bawaan untuk mengubah isi list secara dinamis:
- \`.append(nilai)\`: Menambahkan elemen baru ke urutan paling belakang.
- \`.pop()\`: Menghapus dan mengambil elemen paling belakang.
- \`.pop(index)\`: Menghapus elemen pada index tertentu.
- \`.remove(nilai)\`: Menghapus elemen berdasarkan nilainya.
- \`sum(list)\`: Menjumlahkan seluruh angka di dalam list (sangat cocok untuk menghitung rata-rata nilai).`,
        codeExamples: [
          {
            title: 'Studi Kasus: Rekap Nilai Siswa SMAN 1 Batu',
            description: 'Menambah nilai susulan, menghitung total nilai dan rata-rata kelas secara otomatis.',
            initialCode: `# Nilai awal siswa Informatika
nilai = [80, 85, 90, 75]
print("Nilai Awal :", nilai)

# Tambah nilai siswa susulan
nilai.append(95)
print("Setelah Siswa Susulan Masuk:", nilai)

# Hitung Total dan Rata-rata
total_nilai = sum(nilai)
jumlah_siswa = len(nilai)
rata_rata = total_nilai / jumlah_siswa

print("Total Nilai Kelas :", total_nilai)
print("Jumlah Siswa      :", jumlah_siswa)
print("Rata-rata Nilai   :", rata_rata)`,
          },
        ],
        keyTakeaways: [
          'Perpaduan sum() dan len() menghasilkan rumus rata-rata otomatis yang dinamis.',
          'Kita bisa menggunakan loop: for item in list: print(item) untuk memproses tiap data.',
        ],
      },
    ],
    quiz: [
      {
        id: 401,
        question: 'Jika diberikan list:\nbuah = ["Apel", "Jeruk", "Mangga", "Pisang"]\nManakah kode untuk mengambil kata "Mangga"?',
        codeSnippet: `buah = ["Apel", "Jeruk", "Mangga", "Pisang"]`,
        options: ['buah[1]', 'buah[2]', 'buah[3]', 'buah["Mangga"]'],
        correctAnswer: 1,
        explanation:
          'Index dimulai dari 0: "Apel" (index 0), "Jeruk" (index 1), "Mangga" (index 2), "Pisang" (index 3). Jadi jawabannya buah[2].',
      },
      {
        id: 402,
        question: 'Bagaimana cara cepat mengambil elemen terakhir dari sebuah list tanpa harus tahu berapa jumlah panjangnya?',
        options: ['list[last]', 'list[end]', 'list[-1]', 'list[0]'],
        correctAnswer: 2,
        explanation:
          'Di Python, index negatif [-1] merujuk langsung ke elemen terakhir pada list atau string.',
      },
      {
        id: 403,
        question:
          'Method apakah yang digunakan untuk menambahkan elemen baru ke posisi paling akhir dalam sebuah List?',
        options: ['push()', 'add()', 'append()', 'insert_last()'],
        correctAnswer: 2,
        explanation:
          'Di Python, method resmi untuk menyisipkan data baru di ujung akhir list adalah .append(nilai). Pada bahasa JavaScript digunakan push(), namun di Python adalah append().',
      },
      {
        id: 404,
        question:
          'Berapakah output dari kode berikut?\nangka = [10, 20, 30, 40, 50]\nprint(angka[1:4])',
        codeSnippet: `angka = [10, 20, 30, 40, 50]\nprint(angka[1:4])`,
        options: ['[10, 20, 30]', '[20, 30, 40]', '[20, 30, 40, 50]', '[30, 40]'],
        correctAnswer: 1,
        explanation:
          'Slicing [1:4] mengambil dari index 1 (angka 20) sampai sebelum index 4 (yaitu index 1, 2, 3 yang berisi 20, 30, 40).',
      },
      {
        id: 405,
        question:
          'Diberikan kode:\ndata = [4, 6, 10]\ndata.append(20)\ndata.pop()\nprint(len(data))\nBerapakah panjang list sekarang?',
        codeSnippet: `data = [4, 6, 10]\ndata.append(20)\ndata.pop()\nprint(len(data))`,
        options: ['3', '4', '5', '2'],
        correctAnswer: 0,
        explanation:
          'Awalnya 3 elemen. Setelah .append(20) bertambah jadi 4 elemen. Kemudian .pop() membuang elemen terakhir (20) sehingga kembali menjadi 3 elemen.',
      },
    ],
  },
];
