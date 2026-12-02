import React, { useState } from 'react';
import { Chapter, ChapterProgress } from '../types';
import confetti from 'canvas-confetti';
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowRight,
  BookOpen,
  Award,
  AlertCircle,
  Lightbulb,
} from 'lucide-react';

interface QuizViewProps {
  chapter: Chapter;
  progress?: ChapterProgress;
  onPassQuiz: (score: number) => void;
  onQuizAttempt?: (score: number, passed: boolean) => void;
  onBackToMaterial: () => void;
  onGoToNextChapter?: () => void;
  hasNextChapter: boolean;
}

export const QuizView: React.FC<QuizViewProps> = ({
  chapter,
  progress,
  onPassQuiz,
  onQuizAttempt,
  onBackToMaterial,
  onGoToNextChapter,
  hasNextChapter,
}) => {
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [calculatedScore, setCalculatedScore] = useState(0);

  const totalQuestions = chapter.quiz.length;
  const answeredCount = Object.keys(userAnswers).length;

  const handleSelectOption = (questionId: number, optionIdx: number) => {
    if (submitted) return;
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: optionIdx,
    }));
  };

  const handleSubmitQuiz = () => {
    if (answeredCount < totalQuestions) {
      alert(`Mohon jawab semua soal (${answeredCount}/${totalQuestions} telah dijawab) sebelum mengirimkan kuis.`);
      return;
    }

    let correctCount = 0;
    chapter.quiz.forEach((q) => {
      if (userAnswers[q.id] === q.correctAnswer) {
        correctCount++;
      }
    });

    const score = Math.round((correctCount / totalQuestions) * 100);
    setCalculatedScore(score);
    setSubmitted(true);

    const passed = score >= chapter.passingScore;
    onQuizAttempt?.(score, passed);

    if (passed) {
      // Trigger festive confetti
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore
      }
      onPassQuiz(score);
    }
  };

  const handleRetry = () => {
    setUserAnswers({});
    setSubmitted(false);
    setCalculatedScore(0);
  };

  const isPassed = submitted && calculatedScore >= chapter.passingScore;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Quiz Top Header */}
      <div className="bg-[#EFF4FA] border border-[#D7E3F8] rounded-[28px] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#0061A4] text-white">
                Kuis Evaluasi {chapter.shortTitle}
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#D1E4FF] text-[#001D36]">
                Syarat KKM: {chapter.passingScore}%
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#001D36]">
              Uji Pemahaman: {chapter.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#535F70] mt-1">
              Jawab {totalQuestions} pertanyaan pilihan ganda berikut dengan cermat untuk membuka bab selanjutnya.
            </p>
          </div>

          {/* Progress / Status Pill */}
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-[#D7E3F8] shadow-xs">
            <HelpCircle className="w-4 h-4 text-[#0061A4]" />
            <span className="text-xs font-bold text-[#001D36]">
              Dijawab: {answeredCount} / {totalQuestions} Soal
            </span>
          </div>
        </div>
      </div>

      {/* Result Card Banner if Submitted */}
      {submitted && (
        <div
          className={`rounded-[32px] p-6 sm:p-8 border-2 transition-all duration-300 ${
            isPassed
              ? 'bg-emerald-50/80 border-emerald-500 text-emerald-950'
              : 'bg-amber-50/80 border-amber-500 text-amber-950'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-center gap-6 justify-between">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div
                className={`w-16 h-16 rounded-3xl flex items-center justify-center shrink-0 shadow-md ${
                  isPassed ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                }`}
              >
                {isPassed ? <Award className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-bold">
                  {isPassed ? 'SELAMAT, ANDA LULUS!' : 'BELUM MENCAPAI KKM (80%)'}
                </h3>
                <p className="text-xs sm:text-sm mt-1 text-slate-700">
                  {isPassed
                    ? hasNextChapter
                      ? `Nilai Anda ${calculatedScore}/100. Bab berikutnya telah resmi dibuka!`
                      : `Nilai Anda ${calculatedScore}/100. Luar biasa! Anda telah menyelesaikan seluruh bab! Buka Compiler Python untuk menulis dan menguji program buatan Anda sendiri.`
                    : `Nilai Anda ${calculatedScore}/100. Anda membutuhkan minimal 80% (4 soal benar) untuk membuka bab berikutnya.`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {!isPassed && (
                <button
                  onClick={handleRetry}
                  className="px-6 py-2.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi Kuis</span>
                </button>
              )}

              {isPassed && hasNextChapter && (
                <button
                  onClick={onGoToNextChapter}
                  className="px-6 py-2.5 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  <span>Lanjut ke Bab Berikutnya</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {isPassed && !hasNextChapter && (
                <button
                  onClick={onGoToNextChapter}
                  className="px-6 py-2.5 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  <span>Praktik di Compiler Python</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={onBackToMaterial}
                className="px-4 py-2.5 rounded-full bg-white hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-semibold border border-slate-300 flex items-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Baca Ulang Materi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Questions List */}
      <div className="space-y-6">
        {chapter.quiz.map((q, qIndex) => {
          const selectedAnswer = userAnswers[q.id];
          const isAnswered = selectedAnswer !== undefined;

          return (
            <div
              key={q.id}
              className={`bg-white border rounded-[28px] p-6 sm:p-8 shadow-xs transition-all duration-200 ${
                submitted
                  ? selectedAnswer === q.correctAnswer
                    ? 'border-emerald-300 ring-2 ring-emerald-500/10'
                    : 'border-red-300 ring-2 ring-red-500/10'
                  : 'border-[#E1E8F2] hover:border-[#0061A4]/40'
              }`}
            >
              {/* Question Number & Status Header */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#0061A4] tracking-wider uppercase">
                  Pertanyaan {qIndex + 1} dari {totalQuestions}
                </span>

                {submitted && (
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold ${
                      selectedAnswer === q.correctAnswer
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {selectedAnswer === q.correctAnswer ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Jawaban Benar (+20)
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" /> Belum Tepat
                      </>
                    )}
                  </span>
                )}
              </div>

              {/* Question Text */}
              <p className="text-base sm:text-lg font-bold text-[#001D36] whitespace-pre-line leading-snug">
                {q.question}
              </p>

              {/* Code Snippet if present */}
              {q.codeSnippet && (
                <div className="my-4 p-4 rounded-2xl bg-[#0F172A] border border-slate-800 text-emerald-300 font-mono text-xs sm:text-sm overflow-x-auto shadow-inner">
                  <pre className="selectable-text">{q.codeSnippet}</pre>
                </div>
              )}

              {/* Multiple Choice Options */}
              <div className="mt-4 space-y-2.5">
                {q.options.map((opt, optIdx) => {
                  const isOptionSelected = selectedAnswer === optIdx;
                  const isCorrect = q.correctAnswer === optIdx;

                  let optionStyle =
                    'border-[#D7E3F8] bg-[#F8FAFD] hover:bg-[#EFF4FA] text-[#191C1E]';

                  if (isOptionSelected && !submitted) {
                    optionStyle =
                      'border-[#0061A4] bg-[#D1E4FF]/60 text-[#001D36] font-semibold ring-2 ring-[#0061A4]/20';
                  }

                  if (submitted) {
                    if (isCorrect) {
                      optionStyle =
                        'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold ring-2 ring-emerald-500/20';
                    } else if (isOptionSelected && !isCorrect) {
                      optionStyle =
                        'border-red-500 bg-red-50 text-red-900 font-semibold line-through';
                    } else {
                      optionStyle = 'border-slate-200 bg-slate-50 text-slate-400 opacity-60';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 ${optionStyle} ${
                        !submitted ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 border ${
                            isOptionSelected && !submitted
                              ? 'bg-[#0061A4] text-white border-[#0061A4]'
                              : submitted && isCorrect
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : submitted && isOptionSelected
                              ? 'bg-red-600 text-white border-red-600'
                              : 'bg-white text-[#535F70] border-slate-300'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span className="text-xs sm:text-sm leading-normal">{opt}</span>
                      </div>

                      {submitted && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                      {submitted && isOptionSelected && !isCorrect && (
                        <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation upon submission */}
              {submitted && (
                <div className="mt-4 p-4 rounded-2xl bg-[#EFF4FA] border border-[#D7E3F8] text-xs text-[#001D36] space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#0061A4]">
                    <Lightbulb className="w-4 h-4" />
                    <span>Pembahasan Jawaban:</span>
                  </div>
                  <p className="leading-relaxed text-[#535F70]">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Button Section */}
      {!submitted && (
        <div className="bg-[#EFF4FA] border border-[#D7E3F8] rounded-[28px] p-6 sm:p-8 text-center space-y-3">
          <p className="text-xs sm:text-sm text-[#535F70]">
            Pastikan Anda telah memeriksa setiap jawaban. Kuis akan dievaluasi seketika.
          </p>

          <button
            onClick={handleSubmitQuiz}
            className="px-8 py-3.5 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white font-bold text-sm sm:text-base inline-flex items-center gap-2.5 shadow-md hover:shadow-lg transition-all duration-200 active:scale-95 cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>Kirim Jawaban Kuis ({answeredCount}/{totalQuestions})</span>
          </button>
        </div>
      )}

    </div>
  );
};
