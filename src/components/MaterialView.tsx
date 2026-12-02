import React, { useState } from 'react';
import { Chapter, CodeExample } from '../types';
import { runPythonCodeAsync, ExecutionResult } from '../utils/pythonRunner';
import {
  BookOpen,
  Play,
  RotateCcw,
  CheckCircle,
  HelpCircle,
  Clock,
  Sparkles,
  Terminal,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';

interface MaterialViewProps {
  chapter: Chapter;
  hasRead: boolean;
  onMarkAsReadAndQuiz: () => void;
  onOpenPlaygroundWithCode?: (code: string) => void;
}

export const MaterialView: React.FC<MaterialViewProps> = ({
  chapter,
  hasRead,
  onMarkAsReadAndQuiz,
}) => {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Chapter Hero Banner (Material You 32px rounded, rich blue & white surfaces) */}
      <div className="bg-[#EFF4FA] border border-[#D7E3F8] rounded-[32px] p-6 sm:p-8 relative overflow-hidden">
        {/* Background aura blur */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#D1E4FF]/60 rounded-full blur-2xl pointer-events-none -mr-16 -mt-16" />
        
        <div className="relative z-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#0061A4] text-white">
              SMAN 1 Batu • Informatika
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#D1E4FF] text-[#001D36] flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Est. {chapter.estimatedMinutes} Menit
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" />
              KKM Kuis: {chapter.passingScore}%
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#001D36] tracking-tight leading-tight">
            {chapter.title}
          </h2>

          <p className="text-sm sm:text-base text-[#535F70] mt-3 leading-relaxed">
            {chapter.description}
          </p>

          <div className="mt-5 pt-4 border-t border-[#D7E3F8] flex items-center justify-between text-xs text-[#001D36] font-medium">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#0061A4]" />
              Baca materi di bawah secara saksama sebelum mengerjakan kuis bab.
            </span>
          </div>
        </div>
      </div>

      {/* Chapter Sections */}
      <div className="space-y-6">
        {chapter.sections.map((sec, idx) => (
          <div
            key={sec.id}
            className="bg-white border border-[#E1E8F2] rounded-[28px] p-6 sm:p-8 shadow-xs hover:shadow-md transition-all duration-300"
          >
            {/* Section Header */}
            <div className="flex items-center gap-2 mb-4">
              {sec.badge && (
                <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-[#D1E4FF] text-[#001D36]">
                  {sec.badge}
                </span>
              )}
              <span className="text-xs text-[#535F70] font-medium">
                Bagian {idx + 1} dari {chapter.sections.length}
              </span>
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-[#001D36] mb-3">
              {sec.title}
            </h3>

            {/* Content Body */}
            <div className="prose text-sm sm:text-base text-[#2F4858] leading-relaxed space-y-3 whitespace-pre-line mb-6">
              {sec.content}
            </div>

            {/* Key Takeaways Callout */}
            {sec.keyTakeaways && sec.keyTakeaways.length > 0 && (
              <div className="mb-6 p-4 rounded-2xl bg-[#F0F7FF] border border-[#BFDBFE] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0061A4] uppercase tracking-wide">
                  <Lightbulb className="w-4 h-4" />
                  <span>Poin Kunci yang Harus Diingat:</span>
                </div>
                <ul className="text-xs sm:text-sm text-[#1E3A8A] space-y-1.5 list-disc list-inside">
                  {sec.keyTakeaways.map((item, kIdx) => (
                    <li key={kIdx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Interactive Embedded Code Blocks */}
            {sec.codeExamples && sec.codeExamples.length > 0 && (
              <div className="space-y-4 pt-2">
                <h4 className="text-sm font-bold text-[#001D36] flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#0061A4]" />
                  <span>Praktik Kode Langsung (Interactive Python Runner)</span>
                </h4>
                {sec.codeExamples.map((example, eIdx) => (
                  <EmbeddedCodeRunner key={eIdx} example={example} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Completion & Next Step Card */}
      <div className="bg-[#EFF4FA] border-2 border-[#0061A4]/30 rounded-[32px] p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#0061A4] text-white flex items-center justify-center mx-auto shadow-md">
          <BookOpen className="w-6 h-6" />
        </div>

        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[#001D36]">
            Sudah Paham dengan Seluruh Materi {chapter.shortTitle}?
          </h3>
          <p className="text-xs sm:text-sm text-[#535F70] mt-1 max-w-lg mx-auto">
            Kerjakan kuis berbobot (5 soal pilihan ganda) untuk menguji pemahaman Anda. Anda wajib meraih minimal skor 80% untuk membuka bab berikutnya.
          </p>
        </div>

        <button
          onClick={onMarkAsReadAndQuiz}
          className="px-8 py-3.5 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white font-bold text-sm sm:text-base inline-flex items-center gap-2.5 shadow-md hover:shadow-lg transition-all duration-200 active:scale-95 cursor-pointer"
        >
          <HelpCircle className="w-5 h-5" />
          <span>{hasRead ? 'Lanjut Kerjakan Kuis Sekarang' : 'Saya Sudah Membaca Materi ➔ Mulai Kuis'}</span>
        </button>
      </div>

    </div>
  );
};

interface EmbeddedCodeRunnerProps {
  example: CodeExample;
}

const EmbeddedCodeRunner: React.FC<EmbeddedCodeRunnerProps> = ({ example }) => {
  const [code, setCode] = useState(example.initialCode);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const handleRun = async () => {
    setIsRunning(true);
    try {
      const res = await runPythonCodeAsync(code, { interactive: false, timeoutMs: 10000 });
      setResult(res);
    } finally {
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    setCode(example.initialCode);
    setResult(null);
  };

  return (
    <div className="border border-[#CBD5E1] rounded-2xl overflow-hidden bg-[#0F172A] text-slate-100 shadow-sm">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#1E293B] border-b border-slate-700">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block" />
          <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
          <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
          <span className="text-xs font-mono text-slate-300 ml-2 font-medium">
            {example.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            title="Kembalikan kode awal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0061A4] hover:bg-[#0284C7] text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{isRunning ? 'Menjalankan...' : 'Jalankan Kode'}</span>
          </button>
        </div>
      </div>

      {/* Editable Code Area */}
      <div className="p-4 bg-[#090D16]">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          rows={Math.max(4, code.split('\n').length)}
          className="w-full bg-transparent text-emerald-300 font-mono text-xs sm:text-sm leading-relaxed outline-none resize-y"
        />
      </div>

      {/* Terminal Output */}
      {result && (
        <div className="border-t border-slate-800 bg-[#0A0E1A] p-4 text-xs font-mono">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="flex items-center gap-1 text-[11px] uppercase tracking-wider font-semibold">
              <Terminal className="w-3 h-3" /> Output Terminal Python:
            </span>
            <span className="text-[10px] text-slate-500">
              Waktu eksekusi: {result.executionTimeMs} ms
            </span>
          </div>

          {result.success ? (
            <pre className="selectable-text text-slate-200 font-mono whitespace-pre-wrap break-words leading-relaxed">
              {result.rawOutput || '[Program selesai tanpa output]'}
            </pre>
          ) : (
            <div className="p-2.5 rounded-lg bg-red-950/50 border border-red-800 text-red-300 space-y-1">
              <p className="font-bold flex items-center gap-1 text-red-400">
                <span>Terjadi Kesalahan (Runtime / Syntax):</span>
              </p>
              {result.rawOutput && (
                <pre className="text-slate-200 whitespace-pre-wrap">{result.rawOutput}</pre>
              )}
              <pre className="text-red-200 whitespace-pre-wrap">{result.error}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
