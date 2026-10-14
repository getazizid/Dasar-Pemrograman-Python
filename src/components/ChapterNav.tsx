import React from 'react';
import { Chapter, ChapterProgress } from '../types';
import { CheckCircle2, Lock, BookOpen, HelpCircle, Award, Sparkles, Code2, ArrowRight } from 'lucide-react';

interface ChapterNavProps {
  chapters: Chapter[];
  currentChapterId: number;
  onSelectChapter: (chapterId: number) => void;
  progressList: ChapterProgress[];
  currentMode: 'material' | 'quiz';
  onSetMode: (mode: 'material' | 'quiz') => void;
  onOpenCompiler?: () => void;
}

export const ChapterNav: React.FC<ChapterNavProps> = ({
  chapters,
  currentChapterId,
  onSelectChapter,
  progressList,
  currentMode,
  onSetMode,
  onOpenCompiler,
}) => {
  const getProgress = (id: number) => progressList.find((p) => p.chapterId === id);

  return (
    <aside className="w-full lg:w-80 shrink-0 space-y-4">
      {/* Overview Card */}
      <div className="bg-[#EFF4FA] border border-[#D7E3F8] rounded-[28px] p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0061A4] uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Alur Belajar Berjenjang</span>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#D1E4FF] text-[#001D36]">
            Syarat KKM: 80%
          </span>
        </div>
        <p className="text-xs text-[#535F70] leading-relaxed">
          Siswa SMAN 1 Batu wajib membaca materi dan mengerjakan kuis interaktif sebagai syarat membuka modul berikutnya.
        </p>
      </div>

      {/* Chapter List */}
      <div className="space-y-3">
        {chapters.map((chapter) => {
          const progress = getProgress(chapter.id);
          const isUnlocked = progress?.isUnlocked ?? false;
          const isQuizPassed = progress?.isQuizPassed ?? false;
          const isCurrent = chapter.id === currentChapterId;

          return (
            <div
              key={chapter.id}
              className={`group transition-all duration-300 rounded-[24px] border ${
                isCurrent
                  ? 'bg-white border-[#0061A4] shadow-md ring-2 ring-[#0061A4]/20'
                  : isUnlocked
                  ? 'bg-[#EFF4FA] hover:bg-white border-[#D7E3F8] hover:shadow-sm'
                  : 'bg-slate-100/70 border-slate-200/80 opacity-60 cursor-not-allowed'
              }`}
            >
              <div
                onClick={() => {
                  if (isUnlocked) onSelectChapter(chapter.id);
                }}
                className={`p-4 cursor-pointer ${!isUnlocked ? 'cursor-not-allowed' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {/* Status Badge */}
                    <div
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                        isQuizPassed
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : isCurrent
                          ? 'bg-[#0061A4] text-white shadow-xs'
                          : isUnlocked
                          ? 'bg-[#D1E4FF] text-[#001D36]'
                          : 'bg-slate-300 text-slate-600'
                      }`}
                    >
                      {isQuizPassed ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : !isUnlocked ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <span>0{chapter.id}</span>
                      )}
                    </div>

                    <div>
                      <h4
                        className={`text-sm font-bold leading-tight ${
                          isCurrent ? 'text-[#0061A4]' : 'text-[#001D36]'
                        }`}
                      >
                        {chapter.title}
                      </h4>
                      <p className="text-xs text-[#535F70] mt-1 line-clamp-1">{chapter.tagline}</p>
                    </div>
                  </div>

                  {/* Score Pill if attempted */}
                  {progress && progress.bestScore > 0 && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isQuizPassed
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {progress.bestScore}%
                    </span>
                  )}
                </div>

                {/* Sub-modes if current active chapter */}
                {isCurrent && isUnlocked && (
                  <div className="mt-3 pt-3 border-t border-[#D7E3F8] flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSetMode('material');
                      }}
                      className={`flex-1 py-1.5 px-3 rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                        currentMode === 'material'
                          ? 'bg-[#0061A4] text-white font-semibold shadow-xs'
                          : 'bg-[#EFF4FA] text-[#535F70] hover:bg-[#D7E3F8]'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Baca Materi</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSetMode('quiz');
                      }}
                      className={`flex-1 py-1.5 px-3 rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                        currentMode === 'quiz'
                          ? 'bg-[#0061A4] text-white font-semibold shadow-xs'
                          : 'bg-[#EFF4FA] text-[#535F70] hover:bg-[#D7E3F8]'
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Kuis Bab ({chapter.quiz.length} Soal)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Locked Helper Note */}
              {!isUnlocked && (
                <div className="px-4 pb-3 pt-1 text-[11px] text-slate-500 flex items-center gap-1.5 border-t border-slate-200/50">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Selesaikan kuis Bab {chapter.id - 1} (KKM 80%) untuk membuka</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tahap Akhir: Compiler & Praktik Mandiri Python */}
      {onOpenCompiler && (
        <div className="bg-[#0F172A] text-white rounded-[24px] p-5 border border-slate-800 shadow-md">
          <div className="flex items-center gap-2 mb-2 text-sky-400 text-xs font-bold uppercase tracking-wider">
            <Code2 className="w-4 h-4" />
            <span>Praktik Akhir Siswa</span>
          </div>
          <h4 className="text-sm font-bold text-white mb-1">
            Compiler Python Mandiri
          </h4>
          <p className="text-xs text-slate-400 mb-3 leading-relaxed">
            Tulis kode Python sendiri, uji logika algoritma, dan jalankan program langsung di dalam aplikasi.
          </p>
          <button
            onClick={onOpenCompiler}
            className="w-full py-2.5 px-4 rounded-full bg-[#0061A4] hover:bg-[#0284C7] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-xs cursor-pointer"
          >
            <span>Buka Compiler Python</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Help Card */}
      <div className="p-4 rounded-2xl bg-[#D1E4FF]/40 border border-[#B6D4FF] text-xs text-[#001D36] flex items-start gap-2.5">
        <Award className="w-4 h-4 text-[#0061A4] shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Tips Sukses Informatika:</p>
          <p className="text-[#535F70] mt-0.5">
            Jalankan contoh kode langsung di setiap modul untuk memahami bagaimana program mengeksekusi data sebelum menjawab kuis.
          </p>
        </div>
      </div>
    </aside>
  );
};
