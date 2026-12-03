import React, { useState } from 'react';
import { Student } from '../types';
import { generateSessionToken } from '../utils/sessionStorage';
import {
  GraduationCap,
  ShieldCheck,
  Maximize2,
  AlertTriangle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Shield,
  Clock,
} from 'lucide-react';

interface LoginScreenProps {
  onLogin: (student: Student) => Promise<void> | void;
  onOpenAdmin: () => void;
  sessionNotice?: string | null;
}

const CLASS_GROUPS = [
  {
    label: 'Kelas X',
    options: Array.from({ length: 12 }, (_, i) => `X-${i + 1}`),
  },
  {
    label: 'Kelas XI',
    options: Array.from({ length: 12 }, (_, i) => `XI-${i + 1}`),
  },
  {
    label: 'Kelas XII',
    options: Array.from({ length: 12 }, (_, i) => `XII-${i + 1}`),
  },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  onOpenAdmin,
  sessionNotice,
}) => {
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [nisn, setNisn] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Silakan masukkan nama lengkap Anda.');
      return;
    }

    if (!className.trim()) {
      setError('Silakan pilih kelas Anda.');
      return;
    }

    if (!agreed) {
      setError('Anda harus menyetujui pakta integritas dan tata tertib layar penuh.');
      return;
    }

    setIsSubmitting(true);
    try {
      const studentData: Student = {
        sessionToken: generateSessionToken(),
        name: name.trim(),
        className: className.trim(),
        nisn: nisn.trim() || undefined,
        loginTime: new Date().toISOString(),
        totalViolations: 0,
        violationsList: [],
      };

      await onLogin(studentData);
    } catch (err: any) {
      setError(err?.message || 'Terjadi kesalahan saat masuk.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Organic Material You Blurred Shapes in the background (Blue & Sky tones) */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#0061A4]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#3894E6]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#D1E4FF]/40 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Main Container */}
      <div className="w-full max-w-xl bg-[#EFF4FA] border border-[#D7E3F8] rounded-[32px] sm:rounded-[40px] shadow-lg shadow-blue-900/5 p-6 sm:p-10 relative z-10">
        
        {/* Top Admin Guru Shortcut */}
        <div className="flex justify-end mb-2">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 hover:bg-white border border-[#D7E3F8] text-xs font-semibold text-[#0061A4] shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin Guru</span>
          </button>
        </div>

        {/* School Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-[#0061A4] text-white shadow-md shadow-blue-600/30 mb-4 transform hover:scale-105 transition-transform duration-300">
            <GraduationCap className="w-9 h-9" />
          </div>
          <p className="text-xs font-semibold tracking-wider text-[#0061A4] uppercase">
            SMA NEGERI 1 BATU • MATA PELAJARAN INFORMATIKA
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#001D36] mt-1 tracking-tight">
            Pemrograman Dasar Python
          </h1>
          <p className="text-sm text-[#535F70] mt-1">
            Modul Pembelajaran Interaktif Dasar Pemrograman Python & Kuis Terkunci
          </p>
        </div>

        {sessionNotice && (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-3">
            <Clock className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
            <span>{sessionNotice}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nama Lengkap */}
          <div>
            <label className="block text-xs font-semibold text-[#001D36] mb-1.5 uppercase tracking-wide">
              Nama Lengkap Siswa <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Muhammad Rizky Pratama"
                className="w-full h-13 px-4 bg-[#F8FAFD] border-b-2 border-[#73777F] focus:border-[#0061A4] rounded-t-xl text-[#191C1E] text-base placeholder-[#73777F]/60 outline-none transition-all duration-200 focus:bg-white"
              />
            </div>
            <p className="text-[11px] text-[#535F70] mt-1">
              Gunakan nama lengkap resmi untuk pencetakan sertifikat kelulusan.
            </p>
          </div>

          {/* Kelas & NISN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#001D36] mb-1.5 uppercase tracking-wide">
                Kelas Siswa <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className={`w-full h-13 px-4 bg-[#F8FAFD] border-b-2 border-[#73777F] focus:border-[#0061A4] rounded-t-xl text-base outline-none transition-all duration-200 focus:bg-white cursor-pointer ${
                  className ? 'text-[#191C1E]' : 'text-[#73777F]/70'
                }`}
              >
                <option value="">-- Pilih Kelas --</option>
                {CLASS_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((cls) => (
                      <option key={cls} value={cls}>
                        Kelas {cls}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <p className="text-[11px] text-[#535F70] mt-1">
                Pilih kelas Anda (X-1 s/d X-12, XI-1 s/d XI-12, XII-1 s/d XII-12).
              </p>
            </div>

            {/* NISN / No Absen */}
            <div>
              <label className="block text-xs font-semibold text-[#001D36] mb-1.5 uppercase tracking-wide">
                NISN / No. Absen <span className="text-gray-400 font-normal">(Opsional)</span>
              </label>
              <input
                type="text"
                value={nisn}
                onChange={(e) => setNisn(e.target.value)}
                placeholder="Contoh: 0071234567 / No. 18"
                className="w-full h-13 px-4 bg-[#F8FAFD] border-b-2 border-[#73777F] focus:border-[#0061A4] rounded-t-xl text-[#191C1E] text-base placeholder-[#73777F]/60 outline-none transition-all duration-200 focus:bg-white"
              />
            </div>
          </div>

          {/* Tata Tertib & Aturan Fullscreen */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#D1E4FF]/40 border border-[#B6D4FF] space-y-3">
            <div className="flex items-center gap-2 text-[#001D36] font-bold text-sm">
              <ShieldCheck className="w-5 h-5 text-[#0061A4]" />
              <span>Tata Tertib & Mekanisme Belajar Terkunci</span>
            </div>
            <ul className="text-xs text-[#2F4858] space-y-2 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0061A4] shrink-0 mt-0.5" />
                <span>
                  <strong>Wajib Layar Penuh (Full Screen):</strong> Sistem otomatis beralih ke mode layar penuh saat Anda menekan tombol masuk.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0061A4] shrink-0 mt-0.5" />
                <span>
                  <strong>Anti Pindah Tab / Aplikasi:</strong> Membuka tab lain atau aplikasi lain akan dicatat sebagai <em>pelanggaran disiplin</em> pada rapor evaluasi.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0061A4] shrink-0 mt-0.5" />
                <span>
                  <strong>Reset Otomatis 20 Menit:</strong> Sesi belajar dimulai bersih untuk setiap siswa dan riwayat browser otomatis dibersihkan jika tidak ada aktivitas selama 20 menit.
                </span>
              </li>
            </ul>

            {/* Pakta Persetujuan */}
            <label className="flex items-start gap-3 pt-2 cursor-pointer border-t border-[#B6D4FF]/80">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded text-[#0061A4] focus:ring-[#0061A4]"
              />
              <span className="text-xs font-semibold text-[#001D36]">
                Saya bersedia mematuhi tata tertib, mengaktifkan layar penuh, dan mengerjakan materi secara mandiri serta jujur.
              </span>
            </label>
          </div>

          {/* Action Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-14 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white font-bold text-base flex items-center justify-center gap-3 shadow-md hover:shadow-lg transition-all duration-300 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Maximize2 className="w-5 h-5" />
            <span>{isSubmitting ? 'Menyiapkan Sesi...' : 'Mulai Belajar Mode Full Screen'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>

        {/* Footer info */}
        <div className="mt-8 pt-4 border-t border-[#D7E3F8] text-center text-xs text-[#535F70] flex items-center justify-center gap-2">
          <BookMarked className="w-4 h-4 text-[#0061A4]" />
          <span>SMAN 1 Batu • Terakreditasi A • Jl. Agus Salim 57 Kota Batu</span>
        </div>
      </div>
    </div>
  );
};
