import React, { useState, useEffect } from 'react';
import { runPythonCode, ExecutionResult } from '../utils/pythonRunner';
import {
  Code2,
  Play,
  RotateCcw,
  Trash2,
  Terminal,
  Sparkles,
  Check,
  Copy,
  Download,
  FileCode,
  Sliders,
  HelpCircle,
} from 'lucide-react';

const COMPILER_TEMPLATES = [
  {
    name: '📝 Editor Kosong (Mulai dari Nol)',
    code: `# Tulis kode Python Anda di sini
# Contoh sederhana:
nama = "Siswa SMAN 1 Batu"
print("Halo, selamat datang di Compiler Python!")
print("Nama:", nama)
`,
  },
  {
    name: '1. Variabel & Tipe Data',
    code: `# Praktik Bab 1: Variabel, Tipe Data, & Operator
nama_siswa = "Rangga Pratama"
asal_sekolah = "SMAN 1 Batu"
kelas = "X-2"
nilai_tugas = 92.5
sudah_kumpul = True

print("=== DATA SISWA INFORMATIKA ===")
print("Nama Siswa :", nama_siswa)
print("Sekolah    :", asal_sekolah)
print("Kelas      :", kelas)
print("Nilai      :", nilai_tugas, type(nilai_tugas))
print("Status     :", sudah_kumpul, type(sudah_kumpul))
print("Hasil 10 + 5 * 2 =", 10 + 5 * 2)
`,
  },
  {
    name: '2. Operasi & Logika Boolean',
    code: `# Praktik Bab 2: Kalkulator Matematika & Logika
# Menghitung rumus: Luas segitiga = (alas * tinggi) / 2
alas = 14
tinggi = 8
luas = (alas * tinggi) / 2

print("=== PERHITUNGAN MATEMATIKA ===")
print("Alas           :", alas)
print("Tinggi         :", tinggi)
print("Luas Segitiga  :", luas)
print("2 pangkat 5    :", 2 ** 5)
print("Sisa bagi 29 % 6 :", 29 % 6)

# Uji Logika
nilai_ujian = 85
kehadiran = 90
lulus = (nilai_ujian >= 75) and (kehadiran >= 80)
print("Apakah siswa lulus KKM?", lulus)
`,
  },
  {
    name: '3. Percabangan Nilai (if-elif-else)',
    code: `# Praktik Bab 3: Percabangan Nilai Siswa SMAN 1 Batu
nilai_akhir = 88

print("=== PENENTUAN PREDIKAT NILAI ===")
print("Nilai Siswa :", nilai_akhir)

if nilai_akhir >= 90:
    grade = "A (Sangat Memuaskan)"
elif nilai_akhir >= 80:
    grade = "B (Baik / Kompeten)"
elif nilai_akhir >= 70:
    grade = "C (Cukup)"
else:
    grade = "D (Perlu Bimbingan Khusus)"

print("Predikat    :", grade)
`,
  },
  {
    name: '4. Perulangan (for & while)',
    code: `# Praktik Bab 3: Perulangan Otomatis
print("=== PERULANGAN FOR DENGAN RANGE ===")
for i in range(1, 6):
    print("Baris ke-", i, ": Belajar Python Menyenangkan!")

print("\\n=== HITUNG MUNDUR DENGAN WHILE ===")
hitung = 3
while hitung > 0:
    print("Peluncuran dalam:", hitung)
    hitung -= 1
print("ROKET MELUNCUR! 🚀")
`,
  },
  {
    name: '5. Array / List Data Siswa',
    code: `# Praktik Bab 4: Mengolah Kumpulan Data dengan List
siswa = ["Adit", "Bella", "Citra", "Dion"]
nilai = [88, 92, 79, 95]

print("=== REKAP NILAI INFORMATIKA SMAN 1 BATU ===")
print("Daftar Siswa   :", siswa)
print("Siswa Pertama  :", siswa[0])
print("Siswa Terakhir :", siswa[-1])

# Tambah siswa baru dengan .append()
siswa.append("Eka")
nilai.append(85)

print("Setelah Siswa Baru Ditambah :", siswa)
print("Jumlah Total Nilai          :", sum(nilai))
print("Jumlah Siswa                :", len(siswa))
print("Rata-rata Nilai Kelas       :", sum(nilai) / len(nilai))
`,
  },
  {
    name: '6. Input Interaktif (input())',
    code: `# Praktik Tambahan: Menggunakan Fungsi input()
# Masukkan nilai input di kolom 'Input Pengguna (stdin)' di bawah
nama = input("Masukkan nama Anda: ")
kelas = input("Masukkan kelas: ")
target_nilai = int(input("Masukkan target nilai Anda: "))

print("=== PROFIL TARGET SISWA ===")
print("Nama Siswa   :", nama)
print("Kelas        :", kelas)
print("Target Nilai :", target_nilai)
if target_nilai >= 80:
    print("Semangat luar biasa! Target Anda di atas KKM!")
else:
    print("Ayo tingkatkan target agar mencapai KKM!")
`,
  },
];

export const PythonPlayground: React.FC = () => {
  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem('pysmanaba_saved_code') || COMPILER_TEMPLATES[0].code;
    } catch {
      return COMPILER_TEMPLATES[0].code;
    }
  });

  const [stdinText, setStdinText] = useState('Budi Pratama\nX-7\n90');
  const [showStdin, setShowStdin] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');

  // Save code to local storage on change
  useEffect(() => {
    try {
      localStorage.setItem('pysmanaba_saved_code', code);
    } catch {
      // ignore
    }
  }, [code]);

  const handleRun = () => {
    setIsRunning(true);
    setTimeout(() => {
      const stdinLines = stdinText.split('\n').map((s) => s.trim());
      const res = runPythonCode(code, stdinLines);
      setResult(res);
      setIsRunning(false);
    }, 100);
  };

  const handleClearTerminal = () => {
    setResult(null);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'program_python_sman1batu.py';
    link.click();
    URL.revokeObjectURL(url);
  };

  // Keyboard shortcut Ctrl+Enter or Cmd+Enter to run
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
    }
  };

  const lineCount = Math.max(14, code.split('\n').length);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Header Banner */}
      <div className="bg-[#EFF4FA] border border-[#D7E3F8] rounded-[28px] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#0061A4] text-white">
                Compiler & Editor Python
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#D1E4FF] text-[#001D36]">
                Python 3 In-App Engine
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#001D36]">
              Compiler & Praktik Mandiri Python
            </h2>
            <p className="text-xs sm:text-sm text-[#535F70] mt-1 max-w-2xl leading-relaxed">
              Tulis kode Python Anda sendiri di editor di bawah ini, lalu tekan tombol <strong>Jalankan Program (Run)</strong> untuk melihat output langsung di layar aplikasi!
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowStdin(!showStdin)}
              className={`px-4 py-2.5 rounded-full text-xs font-semibold border transition-all active:scale-95 cursor-pointer ${
                showStdin
                  ? 'bg-[#0061A4] text-white border-[#0061A4]'
                  : 'bg-white text-[#001D36] border-[#D7E3F8] hover:bg-[#D1E4FF]/40'
              }`}
            >
              <span>{showStdin ? 'Sembunyikan Stdin' : 'Input Standar (stdin)'}</span>
            </button>

            <button
              onClick={handleRun}
              disabled={isRunning}
              className="px-6 py-3 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isRunning ? 'Mengeksekusi...' : 'Jalankan Program (Run)'}</span>
            </button>
          </div>
        </div>

        {/* Optional Stdin Bar */}
        {showStdin && (
          <div className="mt-4 p-4 rounded-2xl bg-white border border-[#D7E3F8] animate-in fade-in duration-200">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-[#001D36] uppercase tracking-wide">
                Input Standar Pengguna (untuk fungsi input()):
              </label>
              <span className="text-[11px] text-[#535F70]">Satu baris per pemanggilan input()</span>
            </div>
            <textarea
              rows={3}
              value={stdinText}
              onChange={(e) => setStdinText(e.target.value)}
              placeholder="Ketik baris input di sini..."
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-xs text-slate-800 outline-none focus:border-[#0061A4]"
            />
          </div>
        )}

        {/* Template Selectors */}
        <div className="mt-5 pt-4 border-t border-[#D7E3F8]">
          <span className="text-xs font-bold text-[#535F70] uppercase tracking-wide block mb-2">
            Pilih Template atau Topik Pembelajaran:
          </span>
          <div className="flex flex-wrap gap-2">
            {COMPILER_TEMPLATES.map((tmpl, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setCode(tmpl.code);
                  setResult(null);
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#D7E3F8] text-[#001D36] hover:bg-[#D1E4FF]/60 hover:border-[#0061A4] transition-all active:scale-95 cursor-pointer"
              >
                {tmpl.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compiler IDE Layout: Code Editor + Terminal Console */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        
        {/* Code Editor Panel */}
        <div className="bg-[#0F172A] border border-slate-800 rounded-[28px] overflow-hidden shadow-md">
          <div className="px-5 py-3 bg-[#1E293B] border-b border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-500/80" />
              <span className="w-3 h-3 rounded-full bg-amber-500/80" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="text-xs font-mono text-slate-300 ml-2 font-medium flex items-center gap-1.5">
                <FileCode className="w-3.5 h-3.5 text-sky-400" />
                <span>main.py</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Font size toggle */}
              <button
                onClick={() =>
                  setFontSize((f) => (f === 'sm' ? 'base' : f === 'base' ? 'lg' : 'sm'))
                }
                title="Ubah Ukuran Teks"
                className="px-2 py-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 text-xs font-mono"
              >
                Teks: {fontSize.toUpperCase()}
              </button>

              <button
                onClick={handleCopyCode}
                title="Salin Kode ke Clipboard"
                className="px-2.5 py-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 text-xs flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{copied ? 'Tersalin' : 'Salin'}</span>
              </button>

              <button
                onClick={handleDownload}
                title="Unduh file .py ke komputer"
                className="px-2.5 py-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 text-xs flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Unduh .py</span>
              </button>

              <button
                onClick={() => setCode('')}
                title="Bersihkan Editor"
                className="p-1.5 rounded-lg text-slate-300 hover:text-red-400 hover:bg-slate-700 text-xs transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-4 bg-[#090D16] flex">
            {/* Line numbers column */}
            <div className="select-none text-slate-600 font-mono text-xs sm:text-sm pr-3 text-right border-r border-slate-800 mr-3 leading-relaxed">
              {Array.from({ length: lineCount }).map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            {/* Code text area */}
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              rows={lineCount}
              className={`w-full bg-transparent text-emerald-300 font-mono leading-relaxed outline-none resize-none ${
                fontSize === 'sm' ? 'text-xs' : fontSize === 'lg' ? 'text-base' : 'text-sm'
              }`}
              placeholder="# Tulis kode Python Anda di sini..."
            />
          </div>

          <div className="px-4 py-2 bg-[#0B1020] border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Pintasan: <strong>Ctrl + Enter</strong> untuk menjalankan kode</span>
            <span>Tersimpan Otomatis</span>
          </div>
        </div>

        {/* Console / Output Panel */}
        <div className="bg-[#0B132B] border border-slate-800 rounded-[28px] overflow-hidden shadow-md flex flex-col min-h-[440px]">
          <div className="px-5 py-3 bg-[#1C2541] border-b border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300 font-semibold">
              <Terminal className="w-4 h-4 text-sky-400" />
              <span>Python 3.12 Terminal Output</span>
            </div>

            <div className="flex items-center gap-2">
              {result && (
                <span className="text-[10px] text-slate-400 font-mono">
                  {result.executionTimeMs} ms
                </span>
              )}
              <button
                onClick={handleClearTerminal}
                title="Bersihkan Layar Konsol"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 text-xs transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-5 flex-1 font-mono text-xs sm:text-sm text-slate-200 overflow-y-auto space-y-2">
            {!result ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-20">
                <Terminal className="w-12 h-12 mb-3 opacity-40 text-sky-400" />
                <p className="text-xs font-semibold text-slate-400">Konsol Siap Mengeksekusi</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                  Tulis kode Python Anda di editor sebelah kiri, lalu klik tombol "Jalankan Program (Run)".
                </p>
              </div>
            ) : result.success ? (
              <div className="space-y-1.5">
                <div className="text-[11px] text-emerald-400 pb-1.5 border-b border-slate-800 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                    <span>Eksekusi Berhasil (Status: 0):</span>
                  </span>
                  <span className="text-slate-400 font-mono">{result.executionTimeMs} ms</span>
                </div>
                {result.output.map((line, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-slate-100">
                    <span className="text-sky-400 select-none">&gt;&gt;&gt;</span>
                    <span className="whitespace-pre-wrap">{line}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-red-950/70 border border-red-800 text-red-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-red-400 uppercase tracking-wide">
                  <span>Diagnostik Kesalahan (Traceback / SyntaxError):</span>
                </div>
                <pre className="text-xs text-red-300 font-mono whitespace-pre-wrap leading-relaxed">
                  {result.error}
                </pre>
                <p className="text-[11px] text-slate-400 pt-2 border-t border-red-900/50">
                  Periksa: tanda titik dua (:), tanda petik string ("..."), indentasi 4 spasi, atau penamaan variabel.
                </p>
              </div>
            )}
          </div>

          {/* Quick info footer */}
          <div className="px-5 py-2.5 bg-[#090E1F] border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>SMAN 1 Batu Online Compiler</span>
            <span>print(), input(), type(), len(), range(), sum(), list[], if, for, while</span>
          </div>
        </div>

      </div>

    </div>
  );
};
