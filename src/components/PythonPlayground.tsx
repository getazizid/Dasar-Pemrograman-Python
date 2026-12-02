import React, { useState, useEffect, useCallback } from 'react';
import { runPythonCode, ExecutionResult } from '../utils/pythonRunner';
import { ExamConfig, Student, StudentSubmissionSummary } from '../types';
import {
  fetchExamConfig,
  getStudentSubmissions,
  isSupabaseConfigured,
  submitPythonCode,
} from '../services/supabaseApi';
import { STORAGE_KEYS } from '../utils/sessionStorage';
import {
  Play,
  RotateCcw,
  Trash2,
  Terminal,
  Check,
  Copy,
  Download,
  FileCode,
  Send,
  ClipboardCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  FileSpreadsheet,
  RefreshCw,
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

const PURE_EXAM_STARTER_CODE = `# Tulis kode Python Ulangan Harian Anda di sini\n`;

interface PythonPlaygroundProps {
  student: Student;
  initialExamConfig?: ExamConfig | null;
}

export const PythonPlayground: React.FC<PythonPlaygroundProps> = ({
  student,
  initialExamConfig = null,
}) => {
  const [code, setCode] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SAVED_CODE);
      if (saved !== null) return saved;
    } catch {
      // ignore
    }
    return initialExamConfig?.hide_material
      ? PURE_EXAM_STARTER_CODE
      : COMPILER_TEMPLATES[0].code;
  });

  const [stdinText, setStdinText] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SAVED_STDIN) ?? '';
    } catch {
      return '';
    }
  });
  const [showStdin, setShowStdin] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');

  // Exam & Admin submission state
  const [examConfig, setExamConfig] = useState<ExamConfig | null>(initialExamConfig);
  const [examTitle, setExamTitle] = useState(
    initialExamConfig?.exam_title || 'Ulangan Harian Python'
  );
  const [examTitleEdited, setExamTitleEdited] = useState(false);
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [studentSubmissions, setStudentSubmissions] = useState<StudentSubmissionSummary[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  useEffect(() => {
    if (initialExamConfig) {
      setExamConfig(initialExamConfig);
      if (!examTitleEdited && initialExamConfig.exam_title) {
        setExamTitle(initialExamConfig.exam_title);
      }
      if (initialExamConfig.hide_material) {
        setCode((prev) =>
          prev === COMPILER_TEMPLATES[0].code ? PURE_EXAM_STARTER_CODE : prev
        );
      }
    }
  }, [initialExamConfig, examTitleEdited]);

  const isPureCompilerMode = Boolean(examConfig?.hide_material);

  const loadExamAndHistory = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    setLoadingSubmissions(true);
    try {
      const [cfg, subs] = await Promise.all([
        fetchExamConfig(),
        getStudentSubmissions(student.sessionToken),
      ]);
      if (cfg) {
        setExamConfig(cfg);
        if (!examTitleEdited && cfg.exam_title) {
          setExamTitle(cfg.exam_title);
        }
      }
      setStudentSubmissions(subs);
    } finally {
      setLoadingSubmissions(false);
    }
  }, [student.sessionToken, examTitleEdited]);

  useEffect(() => {
    loadExamAndHistory();
  }, [loadExamAndHistory]);

  // Save code to local storage on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SAVED_CODE, code);
    } catch {
      // ignore
    }
  }, [code]);

  // Save stdin to local storage on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SAVED_STDIN, stdinText);
    } catch {
      // ignore
    }
  }, [stdinText]);

  const hasInputCall = /\binput\s*\(/.test(code);

  const handleRun = () => {
    setIsRunning(true);
    setTimeout(() => {
      const stdinLines = stdinText ? stdinText.split('\n').map((s) => s.trim()) : [];
      const res = runPythonCode(code, stdinLines);
      setResult(res);
      setIsRunning(false);
    }, 100);
  };

  const handleSubmitExam = async () => {
    setSubmitFeedback(null);

    if (!code.trim()) {
      setSubmitFeedback({
        type: 'error',
        message: 'Kode Python masih kosong. Tulis program Anda terlebih dahulu sebelum mengirim.',
      });
      return;
    }

    if (!isSupabaseConfigured()) {
      setSubmitFeedback({
        type: 'error',
        message: 'Server database belum terkonfigurasi. Hubungi guru pengawas.',
      });
      return;
    }

    setIsSubmittingExam(true);
    try {
      const stdinLines = stdinText ? stdinText.split('\n').map((s) => s.trim()) : [];
      const execResult = runPythonCode(code, stdinLines);
      setResult(execResult);

      const outputText = execResult.output.join('\n');
      await submitPythonCode({
        student,
        examTitle: examTitle.trim() || examConfig?.exam_title || 'Ulangan Harian Python',
        code,
        stdinInput: stdinText,
        outputText,
        isSuccess: execResult.success,
        errorText: execResult.error ?? null,
        executionTimeMs: execResult.executionTimeMs,
      });

      const waktu = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setSubmitFeedback({
        type: 'success',
        message: `Jawaban berhasil dikirim ke Halaman Admin Guru pada ${waktu} atas nama ${student.name} (${student.className}).`,
      });

      const updatedSubs = await getStudentSubmissions(student.sessionToken);
      setStudentSubmissions(updatedSubs);
    } catch (err: any) {
      setSubmitFeedback({
        type: 'error',
        message: `Gagal mengirim jawaban: ${err?.message || 'Terjadi kesalahan jaringan.'}`,
      });
    } finally {
      setIsSubmittingExam(false);
    }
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

      {/* Mode Ulangan Harian Banner */}
      {examConfig?.is_exam_active && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-[28px] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-600 text-white">
                  Mode Ulangan Harian Aktif
                </span>
                <span className="text-xs font-semibold text-emerald-900">
                  Peserta: {student.name} ({student.className})
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-emerald-950">
                {examConfig.exam_title}
              </h3>
              {examConfig.exam_instructions && (
                <p className="text-xs sm:text-sm text-emerald-900/90 leading-relaxed max-w-3xl">
                  {examConfig.exam_instructions}
                </p>
              )}
            </div>

            <div className="w-full md:w-72 shrink-0">
              <label className="block text-[11px] font-bold text-emerald-900 uppercase tracking-wide mb-1">
                Judul / Nomor Soal Ulangan
              </label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => {
                  setExamTitle(e.target.value);
                  setExamTitleEdited(true);
                }}
                placeholder="Contoh: UH 1 - Soal No. 1"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-emerald-300 focus:border-emerald-600 text-xs sm:text-sm font-semibold text-slate-800 outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-[#EFF4FA] border border-[#D7E3F8] rounded-[28px] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#0061A4] text-white">
                Compiler & Editor Python
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#D1E4FF] text-[#001D36]">
                Python 3 In-App Engine
              </span>
              {hasInputCall && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                  Terdeteksi input() — isi stdin sebelum kirim
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#001D36]">
              Compiler & Praktik Mandiri Python
            </h2>
            <p className="text-xs sm:text-sm text-[#535F70] mt-1 max-w-2xl leading-relaxed">
              Tulis kode Python Anda di editor di bawah ini, tekan <strong>Jalankan Program (Run)</strong> untuk menguji, lalu tekan <strong>Kirim Jawaban Ulangan</strong> agar kode, inputan, dan output masuk ke Halaman Admin Guru.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowStdin(!showStdin)}
              className={`px-4 py-2.5 rounded-full text-xs font-semibold border transition-all active:scale-95 cursor-pointer ${
                showStdin || hasInputCall
                  ? 'bg-[#0061A4] text-white border-[#0061A4]'
                  : 'bg-white text-[#001D36] border-[#D7E3F8] hover:bg-[#D1E4FF]/40'
              }`}
            >
              <span>{showStdin ? 'Sembunyikan Stdin' : 'Input Standar (stdin)'}</span>
            </button>

            <button
              onClick={handleRun}
              disabled={isRunning || isSubmittingExam}
              className="px-5 py-3 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isRunning ? 'Mengeksekusi...' : 'Jalankan Program (Run)'}</span>
            </button>

            <button
              onClick={handleSubmitExam}
              disabled={isSubmittingExam || isRunning}
              className="px-5 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmittingExam ? 'Mengirim...' : 'Kirim Jawaban Ulangan'}</span>
            </button>
          </div>
        </div>

        {/* If exam banner hidden, still allow editing Judul Soal */}
        {!examConfig?.is_exam_active && (
          <div className="mt-4 pt-4 border-t border-[#D7E3F8] flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="text-xs font-bold text-[#001D36] uppercase tracking-wide shrink-0">
              Judul / Soal Ulangan:
            </label>
            <input
              type="text"
              value={examTitle}
              onChange={(e) => {
                setExamTitle(e.target.value);
                setExamTitleEdited(true);
              }}
              placeholder="Contoh: Ulangan Harian Python - Soal 1"
              className="w-full sm:max-w-md px-3.5 py-2 rounded-xl bg-white border border-[#D7E3F8] focus:border-[#0061A4] text-xs sm:text-sm font-medium text-[#001D36] outline-none"
            />
          </div>
        )}

        {/* Submit Feedback Alert */}
        {submitFeedback && (
          <div
            className={`mt-4 p-4 rounded-2xl border text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in duration-200 ${
              submitFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-800'
            }`}
          >
            {submitFeedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <span className="font-medium">{submitFeedback.message}</span>
          </div>
        )}

        {/* Optional Stdin Bar */}
        {(showStdin || hasInputCall) && (
          <div className="mt-4 p-4 rounded-2xl bg-white border border-[#D7E3F8] animate-in fade-in duration-200">
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
              <label className="text-xs font-bold text-[#001D36] uppercase tracking-wide">
                Input Standar Pengguna (untuk fungsi input()):
              </label>
              <span className="text-[11px] text-[#535F70]">
                Satu baris per pemanggilan input() • Ikut terkirim ke Admin
              </span>
            </div>
            <textarea
              rows={3}
              value={stdinText}
              onChange={(e) => setStdinText(e.target.value)}
              placeholder="Ketik baris input di sini (misal: baris 1 = nama, baris 2 = nilai)..."
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-xs text-slate-800 outline-none focus:border-[#0061A4]"
            />
          </div>
        )}

        {/* Template Selectors (hidden in Pure Compiler Mode) */}
        {!isPureCompilerMode && (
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
                    if (tmpl.code.includes('input(')) {
                      setShowStdin(true);
                      if (!stdinText.trim()) {
                        setStdinText('Budi Pratama\nX-7\n90');
                      }
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#D7E3F8] text-[#001D36] hover:bg-[#D1E4FF]/60 hover:border-[#0061A4] transition-all active:scale-95 cursor-pointer"
                >
                  {tmpl.name}
                </button>
              ))}
            </div>
          </div>
        )}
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

      {/* Student's Submission History for Current Session */}
      <div className="bg-white border border-[#D7E3F8] rounded-[28px] p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#D1E4FF] text-[#0061A4] flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#001D36]">
                Riwayat Pengiriman Ulangan Anda (Sesi Ini)
              </h3>
              <p className="text-xs text-[#535F70]">
                Setiap pengiriman langsung tercatat di Halaman Admin Guru atas nama {student.name}.
              </p>
            </div>
          </div>

          <button
            onClick={loadExamAndHistory}
            disabled={loadingSubmissions}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFF4FA] hover:bg-[#D1E4FF]/60 text-xs font-semibold text-[#0061A4] transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSubmissions ? 'animate-spin' : ''}`} />
            <span>Segarkan Nilai</span>
          </button>
        </div>

        {studentSubmissions.length === 0 ? (
          <div className="text-center py-6 px-4 rounded-2xl bg-[#F8FAFD] border border-dashed border-[#D7E3F8] text-xs text-[#535F70]">
            <FileSpreadsheet className="w-7 h-7 mx-auto mb-2 text-slate-400" />
            Belum ada jawaban ulangan yang dikirim pada sesi ini. Tekan tombol <strong>Kirim Jawaban Ulangan</strong> di atas setelah selesai menulis kode.
          </div>
        ) : (
          <div className="space-y-2.5">
            {studentSubmissions.map((sub) => (
              <div
                key={sub.id}
                className="p-3.5 sm:p-4 rounded-2xl bg-[#F8FAFD] border border-[#E1E8F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-bold text-[#001D36]">
                      {sub.exam_title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        sub.is_success
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {sub.is_success ? 'Eksekusi Sukses' : 'Error'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#535F70] flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    <span>
                      Dikirim: {new Date(sub.submitted_at).toLocaleString('id-ID')}
                    </span>
                  </p>
                  {sub.teacher_notes && (
                    <p className="text-xs text-[#0061A4] bg-[#D1E4FF]/40 px-2.5 py-1 rounded-lg inline-block mt-1">
                      Catatan Guru: {sub.teacher_notes}
                    </p>
                  )}
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  {sub.teacher_score !== null && sub.teacher_score !== undefined ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">
                      Nilai Guru: {sub.teacher_score}/100
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold">
                      Menunggu Penilaian Guru
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
