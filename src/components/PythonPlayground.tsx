import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  runPythonCodeAsync,
  invokeGradioActionAsync,
  preloadPythonEngine,
  subscribeEngineStatus,
  subscribeLoadingPackage,
  stopPythonExecution,
  ExecutionResult,
  PythonEngineStatus,
} from '../utils/pythonRunner';
import { AppPreviewPanel } from './AppPreviewPanel';
import { ExamConfig, Student, StudentSubmissionSummary } from '../types';
import {
  checkStudentAlreadySubmitted,
  fetchExamConfig,
  getStudentSubmissions,
  isSupabaseConfigured,
  submitPythonCode,
} from '../services/supabaseApi';
import { STORAGE_KEYS } from '../utils/sessionStorage';
import {
  Play,
  Square,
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
  AlertTriangle,
  X,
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
  {
    name: '7. Analisis Data (Pandas)',
    code: `# Praktik Analisis Data dengan Pandas
import pandas as pd

data = {
    "Nama": ["Adit", "Bella", "Citra", "Dion", "Eka"],
    "Kelas": ["X-1", "X-1", "X-2", "X-2", "X-1"],
    "Nilai": [88, 92, 76, 95, 84],
}

df = pd.DataFrame(data)
print("=== DATA NILAI SISWA ===")
print(df)
print("\\n=== STATISTIK NILAI ===")
print("Rata-rata :", df["Nilai"].mean())
print("Tertinggi :", df["Nilai"].max())
print("Terendah  :", df["Nilai"].min())
print("\\nSiswa nilai >= 85:")
print(df[df["Nilai"] >= 85])
`,
  },
  {
    name: '8. Web App Interaktif (Streamlit)',
    code: `# Praktik Aplikasi Web Interaktif dengan Streamlit + Pandas
import streamlit as st
import pandas as pd

st.title("Kalkulator Nilai & Rapor Informatika")
st.markdown("Ubah input di bawah untuk melihat hasil secara langsung!")

nama = st.text_input("Nama Siswa", value="Rizky Pratama")
nilai_tugas = st.slider("Nilai Tugas", 0, 100, 85)
nilai_uh = st.slider("Nilai Ulangan Harian", 0, 100, 90)

rata_rata = (nilai_tugas + nilai_uh) / 2
st.metric("Rata-rata Akhir", f"{rata_rata:.1f}", delta="Lulus KKM" if rata_rata >= 80 else "Remedial")

if rata_rata >= 80:
    st.success(f"Selamat {nama}, Anda dinyatakan TUNTAS!")
else:
    st.warning(f"Ayo belajar lagi {nama}, target KKM adalah 80.")

df = pd.DataFrame({
    "Komponen": ["Tugas", "Ulangan Harian", "Rata-rata"],
    "Skor": [nilai_tugas, nilai_uh, rata_rata],
})
st.subheader("Rekap Tabel & Grafik")
st.dataframe(df)
st.bar_chart(df.set_index("Komponen"))
`,
  },
  {
    name: '9. Form Interaktif (Gradio)',
    code: `# Praktik Form Antarmuka dengan Gradio
import gradio as gr

def cek_kelulusan(nama, nilai_teori, nilai_praktik):
    rata = (nilai_teori + nilai_praktik) / 2
    status = "LULUS (Kompeten)" if rata >= 80 else "BELUM LULUS"
    return f"Siswa: {nama} | Rata-rata: {rata:.1f} | Status: {status}"

demo = gr.Interface(
    fn=cek_kelulusan,
    inputs=[
        gr.Textbox(label="Nama Siswa", value="Siti Aisyah"),
        gr.Slider(0, 100, value=85, label="Nilai Teori"),
        gr.Slider(0, 100, value=90, label="Nilai Praktik"),
    ],
    outputs=gr.Textbox(label="Hasil Evaluasi"),
    title="Sistem Cek Kelulusan Python SMAN 1 Batu",
    description="Masukkan nama dan nilai, lalu tekan Submit (Jalankan).",
)

demo.launch()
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
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [showSubmitConfirmModal, setShowSubmitConfirmModal] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [studentSubmissions, setStudentSubmissions] = useState<StudentSubmissionSummary[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  // Real CPython engine status & Programiz-style interactive terminal input state
  const [engineStatus, setEngineStatus] = useState<PythonEngineStatus>('idle');
  const [loadingPackage, setLoadingPackage] = useState<string | null>(null);
  const [interactiveStdin, setInteractiveStdin] = useState<string[]>([]);
  const [pendingInputPrompt, setPendingInputPrompt] = useState<string | null>(null);
  const [terminalInputValue, setTerminalInputValue] = useState('');
  const [streamlitWidgetValues, setStreamlitWidgetValues] = useState<Record<string, any>>({});
  const [isUpdatingPreview, setIsUpdatingPreview] = useState(false);
  const terminalInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const unsubStatus = subscribeEngineStatus(setEngineStatus);
    const unsubPkg = subscribeLoadingPackage(setLoadingPackage);
    preloadPythonEngine();
    return () => {
      unsubStatus();
      unsubPkg();
    };
  }, []);

  useEffect(() => {
    if (pendingInputPrompt !== null) {
      requestAnimationFrame(() => {
        terminalInputRef.current?.focus();
      });
    }
  }, [pendingInputPrompt]);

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
      const activeTitle =
        cfg?.is_exam_active && cfg.exam_title
          ? cfg.exam_title
          : !examTitleEdited && cfg?.exam_title
          ? cfg.exam_title
          : examTitle;

      if (cfg) {
        setExamConfig(cfg);
        if (cfg.is_exam_active && cfg.exam_title) {
          setExamTitle(cfg.exam_title);
        } else if (!examTitleEdited && cfg.exam_title) {
          setExamTitle(cfg.exam_title);
        }
      }
      setStudentSubmissions(subs);

      const already = await checkStudentAlreadySubmitted(student, activeTitle);
      setHasSubmitted(already || subs.length > 0);
    } finally {
      setLoadingSubmissions(false);
    }
  }, [student, examTitleEdited, examTitle]);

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

  const executeWithInteractiveLoop = async (
    stdinLines: string[],
    options?: {
      widgetValues?: Record<string, any>;
      clickedButtonId?: string;
      resetSessionState?: boolean;
    }
  ) => {
    setIsRunning(true);
    setPendingInputPrompt(null);
    try {
      const res = await runPythonCodeAsync(code, {
        stdinLines,
        interactive: true,
        timeoutMs: 10000,
        widgetValues: options?.widgetValues ?? {},
        clickedButtonId: options?.clickedButtonId ?? null,
        resetSessionState: options?.resetSessionState ?? false,
      });
      setResult(res);
      if (res.uiApp?.type === 'streamlit') {
        setStreamlitWidgetValues(res.uiApp.widgetValues || {});
      }
      if (res.needsInput) {
        setPendingInputPrompt(res.inputPrompt ?? '');
        setTerminalInputValue('');
      } else {
        setPendingInputPrompt(null);
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleRun = async () => {
    const presetLines = stdinText.trim().length > 0
      ? stdinText.split('\n')
      : [];
    setInteractiveStdin(presetLines);
    setStreamlitWidgetValues({});
    await executeWithInteractiveLoop(presetLines, {
      widgetValues: {},
      resetSessionState: true,
    });
  };

  const handleStreamlitUpdate = async (
    nextWidgetValues: Record<string, any>,
    clickedButtonId?: string
  ) => {
    setStreamlitWidgetValues(nextWidgetValues);
    setIsUpdatingPreview(true);
    try {
      const stdinLines = stdinText.trim().length > 0 ? stdinText.split('\n') : [];
      const res = await runPythonCodeAsync(code, {
        stdinLines,
        interactive: true,
        timeoutMs: 10000,
        widgetValues: nextWidgetValues,
        clickedButtonId: clickedButtonId ?? null,
        resetSessionState: false,
      });
      setResult(res);
      if (res.uiApp?.type === 'streamlit') {
        setStreamlitWidgetValues(res.uiApp.widgetValues || nextWidgetValues);
      }
    } finally {
      setIsUpdatingPreview(false);
    }
  };

  const handleGradioInvoke = async (
    eventId: string,
    values: Record<string, any> | any[]
  ): Promise<{ success: boolean; error?: string }> => {
    const invokeRes = await invokeGradioActionAsync(eventId, values);
    if (invokeRes.success && invokeRes.outputs) {
      setResult((prev) => {
        if (!prev || prev.uiApp?.type !== 'gradio') return prev;
        return {
          ...prev,
          uiApp: {
            ...prev.uiApp,
            outputValues: {
              ...(prev.uiApp.outputValues || {}),
              ...invokeRes.outputs,
            },
          },
        };
      });
    }
    return { success: invokeRes.success, error: invokeRes.error };
  };

  const handleStop = () => {
    stopPythonExecution();
    setPendingInputPrompt(null);
    setIsRunning(false);
  };

  const handleSubmitTerminalInput = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingInputPrompt === null || isRunning) return;
    const nextStdin = [...interactiveStdin, terminalInputValue];
    setInteractiveStdin(nextStdin);
    setStdinText(nextStdin.join('\n'));
    setTerminalInputValue('');
    await executeWithInteractiveLoop(nextStdin);
  };

  const handleCancelTerminalInput = () => {
    setPendingInputPrompt(null);
    setTerminalInputValue('');
  };

  const handleRequestSubmitExam = () => {
    setSubmitFeedback(null);
    setPendingInputPrompt(null);

    if (hasSubmitted) {
      setSubmitFeedback({
        type: 'error',
        message: 'Anda sudah mengirim jawaban untuk ulangan ini (maksimal 1 kali kirim per siswa).',
      });
      return;
    }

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

    setShowSubmitConfirmModal(true);
  };

  const handleConfirmSubmitExam = async () => {
    setShowSubmitConfirmModal(false);
    setSubmitFeedback(null);
    setPendingInputPrompt(null);

    if (hasSubmitted) return;

    const effectiveTitle = examConfig?.is_exam_active
      ? examConfig.exam_title || 'Ulangan Harian Python'
      : examTitle.trim() || examConfig?.exam_title || 'Ulangan Harian Python';

    setIsSubmittingExam(true);
    try {
      const stdinLines = stdinText.length > 0 ? stdinText.split('\n') : [];
      const execResult = await runPythonCodeAsync(code, {
        stdinLines,
        interactive: false,
        timeoutMs: 10000,
        widgetValues: streamlitWidgetValues,
      });
      setResult(execResult);

      const uiSummary =
        execResult.uiApp?.type === 'streamlit'
          ? `[Streamlit App: ${execResult.uiApp.elements.length} komponen dirender]`
          : execResult.uiApp?.type === 'gradio'
          ? `[Gradio App: ${execResult.uiApp.title}]`
          : '';
      const outputText =
        execResult.rawOutput || execResult.output.join('\n') || uiSummary;
      await submitPythonCode({
        student,
        examTitle: effectiveTitle,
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

      setHasSubmitted(true);
      setSubmitFeedback({
        type: 'success',
        message: `Jawaban berhasil dikirim ke Halaman Admin Guru pada ${waktu} atas nama ${student.name} (${student.className}).`,
      });

      const updatedSubs = await getStudentSubmissions(student.sessionToken);
      setStudentSubmissions(updatedSubs);
    } catch (err: any) {
      const msg = err?.message || 'Terjadi kesalahan jaringan.';
      if (msg.toLowerCase().includes('sudah mengirim')) {
        setHasSubmitted(true);
      }
      setSubmitFeedback({
        type: 'error',
        message: `Gagal mengirim jawaban: ${msg}`,
      });
    } finally {
      setIsSubmittingExam(false);
    }
  };

  const handleClearTerminal = () => {
    setResult(null);
    setPendingInputPrompt(null);
    setTerminalInputValue('');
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

  const insertAtCursor = (text: string, cursorOffset?: number) => {
    const target = editorRef.current;
    if (!target) {
      setCode((prev) => prev + text);
      return;
    }

    const start = target.selectionStart ?? code.length;
    const end = target.selectionEnd ?? code.length;
    const selected = code.slice(start, end);

    let inserted = text;
    let nextPos = start + text.length;

    // Wrap selected text inside pairs like (), "", []
    if (cursorOffset !== undefined && selected.length > 0 && text.length === 2) {
      inserted = text[0] + selected + text[1];
      nextPos = start + inserted.length;
    } else if (cursorOffset !== undefined) {
      nextPos = start + cursorOffset;
    }

    const nextCode = code.slice(0, start) + inserted + code.slice(end);
    setCode(nextCode);

    requestAnimationFrame(() => {
      target.focus();
      target.selectionStart = target.selectionEnd = nextPos;
    });
  };

  const handleIndent = () => {
    const target = editorRef.current;
    if (!target) return;
    const start = target.selectionStart ?? code.length;
    const end = target.selectionEnd ?? code.length;
    const nextCode = code.slice(0, start) + '    ' + code.slice(end);
    setCode(nextCode);
    requestAnimationFrame(() => {
      target.focus();
      target.selectionStart = target.selectionEnd = start + 4;
    });
  };

  const handleOutdent = () => {
    const target = editorRef.current;
    if (!target) return;
    const start = target.selectionStart ?? code.length;
    const end = target.selectionEnd ?? code.length;
    const lineStart = code.lastIndexOf('\n', start - 1) + 1;
    const lineText = code.slice(lineStart, end);
    const match = lineText.match(/^ {1,4}/);
    if (!match) {
      target.focus();
      return;
    }
    const removeLen = match[0].length;
    const nextCode = code.slice(0, lineStart) + code.slice(lineStart + removeLen);
    setCode(nextCode);
    requestAnimationFrame(() => {
      target.focus();
      target.selectionStart = Math.max(lineStart, start - removeLen);
      target.selectionEnd = Math.max(lineStart, end - removeLen);
    });
  };

  // Python editor ergonomics: Ctrl+Enter run, Tab/Shift+Tab indent, Enter auto-indent
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        handleOutdent();
      } else {
        handleIndent();
      }
      return;
    }

    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const lineStart = code.lastIndexOf('\n', start - 1) + 1;
      const currentLine = code.slice(lineStart, start);
      const indentMatch = currentLine.match(/^\s*/);
      let nextIndent = indentMatch ? indentMatch[0] : '';
      if (currentLine.trim().endsWith(':')) {
        nextIndent += '    ';
      }
      if (nextIndent.length > 0) {
        e.preventDefault();
        const insert = '\n' + nextIndent;
        const nextCode = code.slice(0, start) + insert + code.slice(end);
        setCode(nextCode);
        requestAnimationFrame(() => {
          target.selectionStart = target.selectionEnd = start + insert.length;
        });
      }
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
                Judul Ulangan (Terkunci oleh Guru)
              </label>
              <input
                type="text"
                readOnly
                value={examConfig.exam_title || examTitle}
                className="w-full px-3.5 py-2 rounded-xl bg-emerald-100/70 border border-emerald-300 text-xs sm:text-sm font-semibold text-emerald-950 outline-none cursor-not-allowed"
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
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
                  engineStatus === 'ready'
                    ? 'bg-emerald-100 text-emerald-900'
                    : engineStatus === 'error'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-[#D1E4FF] text-[#001D36]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    engineStatus === 'ready'
                      ? 'bg-emerald-500'
                      : engineStatus === 'error'
                      ? 'bg-red-500'
                      : 'bg-[#0061A4] animate-pulse'
                  }`}
                />
                <span>
                  {loadingPackage
                    ? `Memuat library ${loadingPackage}...`
                    : engineStatus === 'ready'
                    ? 'Python 3.12 (CPython)'
                    : engineStatus === 'loading'
                    ? 'Memuat CPython 3.12...'
                    : engineStatus === 'error'
                    ? 'Gagal memuat engine'
                    : 'Menyiapkan CPython 3.12'}
                </span>
              </span>
              {hasInputCall && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                  Terdeteksi input() — bisa ketik langsung di terminal atau isi stdin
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

            {isRunning ? (
              <button
                onClick={handleStop}
                className="px-5 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>
                  {engineStatus === 'loading' ? 'Batal Muat' : 'Hentikan (Stop)'}
                </span>
              </button>
            ) : (
              <button
                onClick={handleRun}
                disabled={isSubmittingExam}
                className="px-5 py-3 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Jalankan Program (Run)</span>
              </button>
            )}

            <button
              onClick={handleRequestSubmitExam}
              disabled={isSubmittingExam || isRunning || hasSubmitted}
              className={`px-5 py-3 rounded-full font-bold text-sm flex items-center gap-2 shadow-md transition-all ${
                hasSubmitted
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 shadow-none cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white hover:shadow-lg active:scale-95 cursor-pointer disabled:opacity-50'
              }`}
            >
              {hasSubmitted ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Jawaban Sudah Terkirim (1/1)</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{isSubmittingExam ? 'Mengirim...' : 'Kirim Jawaban Ulangan'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Already Submitted Notice */}
        {hasSubmitted && (
          <div className="mt-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Status Pengiriman: Sudah Terkirim (1/1).</strong> Setiap siswa hanya dapat mengirim jawaban 1 kali. Jika perlu kirim ulang, hubungi Guru untuk menghapus kiriman sebelumnya di Halaman Admin.
            </span>
          </div>
        )}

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
              ref={editorRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              rows={lineCount}
              className={`w-full bg-transparent text-emerald-300 font-mono leading-relaxed outline-none resize-none ${
                fontSize === 'sm' ? 'text-xs' : fontSize === 'lg' ? 'text-base' : 'text-sm'
              }`}
              placeholder="# Tulis kode Python Anda di sini..."
            />
          </div>

          {/* Mobile & Touch Quick Coding Toolbar */}
          <div className="px-3 py-2 bg-[#131C31] border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleIndent}
              title="Tambah Indentasi (4 spasi)"
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 active:scale-95 text-sky-300 font-mono text-xs font-bold shrink-0 cursor-pointer"
            >
              Tab →
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleOutdent}
              title="Kurangi Indentasi (4 spasi)"
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 font-mono text-xs font-bold shrink-0 cursor-pointer"
            >
              ← Unindent
            </button>

            <span className="h-4 w-px bg-slate-700 mx-0.5 shrink-0" />

            {[
              { label: ':', text: ':' },
              { label: '()', text: '()', offset: 1 },
              { label: '""', text: '""', offset: 1 },
              { label: '[]', text: '[]', offset: 1 },
              { label: '=', text: '=' },
              { label: '_', text: '_' },
              { label: '#', text: '# ' },
            ].map((sym) => (
              <button
                key={sym.label}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor(sym.text, sym.offset)}
                className="min-w-[34px] px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 active:scale-95 text-emerald-300 font-mono text-xs font-bold shrink-0 cursor-pointer"
              >
                {sym.label}
              </button>
            ))}

            <div className="ml-auto pl-2 shrink-0">
              {isRunning ? (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleStop}
                  className="px-3 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleRun}
                  disabled={isSubmittingExam}
                  className="px-3 py-1.5 rounded-full bg-[#0061A4] hover:bg-[#0284C7] text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Jalankan</span>
                </button>
              )}
            </div>
          </div>

          <div className="px-4 py-2 bg-[#0B1020] border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between flex-wrap gap-2">
            <span>Pintasan: <strong>Ctrl + Enter</strong> / <strong>Tab</strong> atau pakai toolbar di atas</span>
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

          <div className="p-5 flex-1 font-mono text-xs sm:text-sm text-slate-200 overflow-y-auto space-y-3">
            {isRunning && !result ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-20">
                <RefreshCw className="w-10 h-10 mb-3 animate-spin text-sky-400" />
                <p className="text-xs font-semibold text-slate-300">
                  {loadingPackage
                    ? `Mengunduh & memuat library ${loadingPackage}...`
                    : engineStatus === 'loading'
                    ? 'Memuat runtime CPython 3.12 (pertama kali)...'
                    : 'Mengeksekusi kode Python...'}
                </p>
              </div>
            ) : !result ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-20">
                <Terminal className="w-12 h-12 mb-3 opacity-40 text-sky-400" />
                <p className="text-xs font-semibold text-slate-400">Konsol Siap Mengeksekusi</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                  Tulis kode Python Anda di editor sebelah kiri, lalu klik tombol "Jalankan Program (Run)".
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  className={`text-[11px] pb-1.5 border-b border-slate-800 flex items-center justify-between ${
                    pendingInputPrompt !== null
                      ? 'text-amber-300'
                      : result.success
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-bold">
                    <span
                      className={`w-2 h-2 rounded-full inline-block ${
                        pendingInputPrompt !== null
                          ? 'bg-amber-400 animate-pulse'
                          : result.success
                          ? 'bg-emerald-400'
                          : 'bg-red-400'
                      }`}
                    />
                    <span>
                      {pendingInputPrompt !== null
                        ? 'Menunggu Input Pengguna (input()):'
                        : result.success
                        ? 'Eksekusi Berhasil (CPython 3.12):'
                        : 'Eksekusi Berhenti dengan Error:'}
                    </span>
                  </span>
                  <span className="text-slate-400 font-mono">{result.executionTimeMs} ms</span>
                </div>

                {result.uiApp && (
                  <AppPreviewPanel
                    uiApp={result.uiApp}
                    onStreamlitUpdate={handleStreamlitUpdate}
                    onGradioInvoke={handleGradioInvoke}
                    isUpdating={isUpdatingPreview}
                  />
                )}

                {result.rawOutput ? (
                  <pre className="selectable-text font-mono text-xs sm:text-sm text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                    {result.rawOutput}
                  </pre>
                ) : (
                  result.success &&
                  !result.uiApp &&
                  pendingInputPrompt === null && (
                    <p className="text-xs text-slate-400 italic">
                      [Program selesai dieksekusi dengan baik, tidak ada teks dicetak.]
                    </p>
                  )
                )}

                {pendingInputPrompt !== null && (
                  <form
                    onSubmit={handleSubmitTerminalInput}
                    className="p-3 rounded-xl bg-[#162038] border border-sky-500/40 space-y-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {pendingInputPrompt && (
                        <span className="text-amber-300 font-mono text-xs sm:text-sm whitespace-pre-wrap">
                          {pendingInputPrompt}
                        </span>
                      )}
                      <input
                        ref={terminalInputRef}
                        type="text"
                        value={terminalInputValue}
                        onChange={(e) => setTerminalInputValue(e.target.value)}
                        placeholder="Ketik input lalu tekan Enter..."
                        disabled={isRunning}
                        className="flex-1 min-w-[160px] bg-[#090D16] border border-slate-700 focus:border-sky-400 rounded-lg px-3 py-1.5 text-emerald-300 font-mono text-xs sm:text-sm outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleCancelTerminalInput}
                        className="px-3 py-1 rounded-full text-[11px] font-semibold text-slate-300 hover:bg-slate-700 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isRunning}
                        className="px-4 py-1 rounded-full bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        Kirim Input (Enter)
                      </button>
                    </div>
                  </form>
                )}

                {!result.success && result.error && (
                  <div className="p-4 rounded-xl bg-red-950/70 border border-red-800 text-red-200 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-red-400 uppercase tracking-wide">
                      <span>Traceback / Error Python:</span>
                    </div>
                    <pre className="selectable-text text-xs text-red-300 font-mono whitespace-pre-wrap leading-relaxed">
                      {result.error}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick info footer */}
          <div className="px-5 py-2.5 bg-[#090E1F] border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between flex-wrap gap-2">
            <span>SMAN 1 Batu Online Compiler • CPython 3.12</span>
            <span>Mendukung penuh: Python 3.12, pandas, numpy, streamlit, gradio, math, random, dll.</span>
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

      {/* Confirmation Modal Before Submitting Exam Answer */}
      {showSubmitConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white border border-[#D7E3F8] rounded-[28px] p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#001D36]">
                    Konfirmasi Kirim Jawaban Ulangan
                  </h3>
                  <p className="text-xs text-[#535F70]">
                    Periksa data Anda sebelum mengirim
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowSubmitConfirmModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FAFD] border border-[#D7E3F8] space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[#535F70]">Nama Siswa:</span>
                <span className="font-bold text-[#001D36] text-right">{student.name}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#535F70]">Kelas:</span>
                <span className="font-bold text-[#001D36] text-right">{student.className}</span>
              </div>
              {student.nisn && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#535F70]">NISN / Absen:</span>
                  <span className="font-semibold text-[#001D36] text-right">{student.nisn}</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-[#535F70]">Judul Ulangan:</span>
                <span className="font-bold text-[#0061A4] text-right">
                  {examConfig?.is_exam_active
                    ? examConfig.exam_title || 'Ulangan Harian Python'
                    : examTitle.trim() || 'Ulangan Harian Python'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#535F70]">Jumlah Baris Kode:</span>
                <span className="font-mono font-bold text-[#001D36] text-right">
                  {code.split('\n').length} baris
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 leading-relaxed">
              <strong>Perhatian:</strong> Setiap siswa hanya dapat mengirim jawaban{' '}
              <strong>1 kali</strong> dan tidak dapat mengirim ulang setelah dikirim. Pastikan kode sudah dijalankan dan diperiksa dengan benar.
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowSubmitConfirmModal(false)}
                className="px-4 py-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Batal, Periksa Lagi
              </button>
              <button
                type="button"
                onClick={handleConfirmSubmitExam}
                className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Ya, Kirim Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
