import React, { useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import { Student, ChapterProgress } from '../types';
import { CURRICULUM_DATA } from '../data/curriculum';
import {
  Printer,
  Award,
  CheckCircle2,
  AlertTriangle,
  GraduationCap,
  Calendar,
  User,
  ShieldCheck,
  FileText,
  Image as ImageIcon,
  Download,
} from 'lucide-react';

interface CertificateViewProps {
  student: Student;
  progressList: ChapterProgress[];
  totalViolations: number;
}

export const CertificateView: React.FC<CertificateViewProps> = ({
  student,
  progressList,
  totalViolations,
}) => {
  const certificateRef = useRef<HTMLDivElement>(null);
  const [isExportingJpg, setIsExportingJpg] = useState(false);

  const allPassed = CURRICULUM_DATA.every((c) => {
    const p = progressList.find((prog) => prog.chapterId === c.id);
    return p?.isQuizPassed;
  });

  const scores = CURRICULUM_DATA.map((c) => {
    const p = progressList.find((prog) => prog.chapterId === c.id);
    return p?.bestScore || 0;
  });

  const totalScore = scores.reduce((a, b) => a + b, 0);
  const averageScore = Math.round(totalScore / CURRICULUM_DATA.length);

  const getPredicate = (avg: number) => {
    if (avg >= 90) return { grade: 'A', text: 'Sangat Memuaskan (Cum Laude)' };
    if (avg >= 80) return { grade: 'B', text: 'Baik (Kompeten)' };
    if (avg >= 70) return { grade: 'C', text: 'Cukup' };
    return { grade: 'D', text: 'Perlu Pendampingan' };
  };

  const predicate = getPredicate(averageScore);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJpg = async () => {
    if (!certificateRef.current) return;
    setIsExportingJpg(true);
    try {
      // Tunggu render selesai
      await new Promise((r) => setTimeout(r, 100));
      const dataUrl = await toJpeg(certificateRef.current, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      const safeName = student.name.trim().replace(/[^a-zA-Z0-9]/g, '_');
      link.download = `Sertifikat_Python_SMAN1Batu_${safeName}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Gagal mengekspor sertifikat JPG:', err);
      alert('Terjadi kendala saat mengekspor JPG. Anda juga dapat menggunakan opsi Cetak / Simpan PDF.');
    } finally {
      setIsExportingJpg(false);
    }
  };

  const currentDate = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Action / Status Bar (Hidden in print) */}
      <div className="no-print bg-[#EFF4FA] border border-[#D7E3F8] rounded-[28px] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#0061A4] text-white">
              Dokumen Resmi SMAN 1 Batu
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                allPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {allPassed ? 'LULUS SELURUH BAB' : 'PROSES PEMBELAJARAN'}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#001D36]">
            Sertifikat & Rapor Hasil Belajar Informatika
          </h2>
          <p className="text-xs sm:text-sm text-[#535F70] mt-1">
            {allPassed
              ? 'Selamat! Anda telah menyelesaikan seluruh bab dan kuis. Cetak sertifikat ini sebagai bukti kelulusan kompetensi dasar Python.'
              : 'Selesaikan dan luluskan kuis seluruh bab (1 s/d 4) untuk mencetak sertifikat resmi.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleDownloadJpg}
            disabled={isExportingJpg}
            className="px-5 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer disabled:opacity-60"
          >
            <ImageIcon className="w-4 h-4" />
            <span>{isExportingJpg ? 'Memproses JPG...' : 'Unduh Gambar (JPG)'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-5 py-3 rounded-full bg-[#0061A4] hover:bg-[#004e84] text-white font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      {/* Progress Breakdown Cards (Hidden in print if needed, but useful for student overview) */}
      {!allPassed && (
        <div className="no-print bg-amber-50/80 border border-amber-300 rounded-[24px] p-5">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm mb-3">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>Persyaratan Belum Lengkap:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {CURRICULUM_DATA.map((ch) => {
              const p = progressList.find((prog) => prog.chapterId === ch.id);
              const isPassed = p?.isQuizPassed;
              return (
                <div
                  key={ch.id}
                  className={`p-3 rounded-xl border text-xs ${
                    isPassed
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-white border-amber-200 text-slate-700'
                  }`}
                >
                  <p className="font-bold">{ch.shortTitle}</p>
                  <p className="mt-1">
                    Status:{' '}
                    <span className="font-semibold">
                      {isPassed ? `Lulus (${p?.bestScore}%)` : 'Belum Lulus'}
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Official Certificate & Report Container (Printable and Exportable as JPG) */}
      <div
        ref={certificateRef}
        className="bg-white border-4 border-[#0061A4] rounded-[32px] p-8 sm:p-14 shadow-xl relative overflow-hidden print:border-2 print:shadow-none print:p-6 print:rounded-none"
      >
        
        {/* Subtle decorative border corner */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#D1E4FF]/40 rounded-bl-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#D1E4FF]/40 rounded-tr-full pointer-events-none" />

        {/* Kop Surat Resmi SMAN 1 Batu */}
        <div className="border-b-2 border-slate-900 pb-5 mb-8 text-center relative">
          <div className="flex items-center justify-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-[#0061A4] text-white flex items-center justify-center shadow-md print:border">
              <GraduationCap className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-wider text-slate-700 uppercase">
                PEMERINTAH PROVINSI JAWA TIMUR • DINAS PENDIDIKAN
              </p>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[#001D36] tracking-tight">
                SMA NEGERI 1 BATU
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-600">
                Jl. KH. Agus Salim No. 57, Sisir, Kec. Batu, Kota Batu, Jawa Timur 65314
              </p>
            </div>
          </div>
          <div className="h-0.5 bg-slate-900 mt-3" />
          <div className="h-1 bg-[#0061A4] mt-0.5" />
        </div>

        {/* Certificate Title */}
        <div className="text-center mb-8">
          <span className="inline-block px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-[#D1E4FF] text-[#001D36] mb-2 print:border">
            LEMBAR HASIL EVALUASI & KOMPETENSI SISWA
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#001D36] uppercase tracking-wide">
            SERTIFIKAT KELULUSAN PEMROGRAMAN PYTHON
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Nomor Registrasi: SMAN1BATU/INF/{new Date().getFullYear()}/
            {student.className.replace('-', '')}/
            {Math.floor(1000 + Math.random() * 9000)}
          </p>
        </div>

        {/* Student Identity Section */}
        <div className="bg-[#F8FAFD] border border-[#D7E3F8] rounded-2xl p-5 mb-8 print:bg-transparent print:border-slate-300">
          <p className="text-xs text-slate-600 mb-3 font-medium">
            Menerangkan bahwa peserta didik di bawah ini:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#0061A4]" />
              <span className="text-slate-600 w-28">Nama Lengkap:</span>
              <span className="font-bold text-slate-900 uppercase">{student.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#0061A4]" />
              <span className="text-slate-600 w-28">Kelas:</span>
              <span className="font-bold text-slate-900">{student.className}</span>
            </div>
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0061A4]" />
              <span className="text-slate-600 w-28">NISN / Absen:</span>
              <span className="font-semibold text-slate-800">
                {student.nisn || 'Terdata di Presensi Kelas'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0061A4]" />
              <span className="text-slate-600 w-28">Tanggal Terbit:</span>
              <span className="font-semibold text-slate-800">{currentDate}</span>
            </div>
          </div>
        </div>

        {/* Statement */}
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-6 text-justify">
          Telah menyelesaikan seluruh rangkaian modul materi pembelajaran dan evaluasi kuis interaktif <strong>Mata Pelajaran Informatika</strong> materi pokok <em>Dasar Pemrograman Python (Variabel, Tipe Data, Operator, Matematika & Logika, Percabangan, Perulangan, serta Array / List Data)</em> dengan rincian capaian sebagai berikut:
        </p>

        {/* Scores Table */}
        <div className="border border-slate-300 rounded-2xl overflow-hidden mb-6">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead className="bg-[#EFF4FA] border-b border-slate-300 text-slate-800 font-bold">
              <tr>
                <th className="py-2.5 px-4 w-12 text-center">No</th>
                <th className="py-2.5 px-4">Materi Pokok / Bab Pembelajaran</th>
                <th className="py-2.5 px-4 text-center w-24">KKM</th>
                <th className="py-2.5 px-4 text-center w-28">Nilai Siswa</th>
                <th className="py-2.5 px-4 text-center w-32">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {CURRICULUM_DATA.map((ch, idx) => {
                const p = progressList.find((prog) => prog.chapterId === ch.id);
                const score = p?.bestScore || 0;
                const isPassed = p?.isQuizPassed;

                return (
                  <tr key={ch.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 text-center font-mono">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">{ch.title}</td>
                    <td className="py-2.5 px-4 text-center font-mono text-slate-600">80</td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-[#0061A4]">
                      {score}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          isPassed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isPassed ? 'TUNTAS' : 'BELUM TUNTAS'}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {/* Rata-Rata Row */}
              <tr className="bg-[#F8FAFD] font-bold text-slate-900 border-t-2 border-slate-300">
                <td colSpan={3} className="py-3 px-4 text-right">
                  RATA-RATA NILAI AKHIR (KOMPETENSI):
                </td>
                <td className="py-3 px-4 text-center text-base font-mono text-[#0061A4]">
                  {averageScore}
                </td>
                <td className="py-3 px-4 text-center">
                  <span className="font-bold text-slate-800">
                    Predikat {predicate.grade}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Security & Integrity Note */}
        <div className="mb-10 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-800">Catatan Kedisiplinan & Integritas Ujian:</p>
            <p className="text-slate-600 mt-0.5">
              {totalViolations === 0 ? (
                <span className="text-emerald-700 font-semibold">
                  Siswa menunjukkan integritas prima: 0 kali pelanggaran (Layar Penuh dipatuhi, tidak ada perpindahan tab).
                </span>
              ) : (
                <span className="text-amber-800 font-semibold">
                  Tercatat {totalViolations} kali pelanggaran disiplin (keluar layar penuh atau berpindah jendela selama proses pembelajaran).
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Signatures & School Stamp Section */}
        <div className="grid grid-cols-2 gap-8 text-center text-xs sm:text-sm pt-4">
          <div>
            <p className="text-slate-600">Mengetahui,</p>
            <p className="font-bold text-slate-800">Kepala SMAN 1 Batu</p>
            <div className="h-20 flex items-center justify-center relative">
              {/* Digital Stamp Simulation */}
              <div className="w-20 h-20 rounded-full border-2 border-dashed border-[#0061A4]/40 flex items-center justify-center text-[9px] font-bold text-[#0061A4] rotate-[-15deg] select-none">
                SMAN 1 BATU
                <br />
                TERVERIFIKASI
              </div>
            </div>
            <p className="font-bold text-slate-900 underline">Anto Dwi Cahyono, S.Pd., M.M.</p>
            <p className="text-[11px] text-slate-500">NIP. 196710231990011001</p>
          </div>

          <div>
            <p className="text-slate-600">Kota Batu, {currentDate}</p>
            <p className="font-bold text-slate-800">Guru Pengampu Informatika</p>
            <div className="h-20 flex items-center justify-center">
              <span className="font-serif italic text-lg text-slate-600 select-none">
                [Tanda Tangan Digital]
              </span>
            </div>
            <p className="font-bold text-slate-900 underline">Abdul Aziz, S.Kom., Gr.</p>
            <p className="text-[11px] text-slate-500">NIP. 199406232022211006</p>
          </div>
        </div>

      </div>

    </div>
  );
};
