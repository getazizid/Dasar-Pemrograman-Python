import React, { useState } from 'react';
import { Student } from '../types';
import {
  ShieldAlert,
  Maximize2,
  Minimize2,
  BookOpen,
  Code2,
  Award,
  LogOut,
  GraduationCap,
  ChevronDown,
  CheckCircle2,
} from 'lucide-react';

interface HeaderProps {
  student: Student;
  activeTab: 'curriculum' | 'playground' | 'certificate';
  setActiveTab: (tab: 'curriculum' | 'playground' | 'certificate') => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  totalViolations: number;
  onOpenViolationLog: () => void;
  onLogout: () => void;
  isCourseCompleted: boolean;
  completedCount?: number;
  totalCount?: number;
  hideMaterial?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  student,
  activeTab,
  setActiveTab,
  isFullscreen,
  onToggleFullscreen,
  totalViolations,
  onOpenViolationLog,
  onLogout,
  isCourseCompleted,
  completedCount = 0,
  totalCount = 4,
  hideMaterial = false,
}) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 bg-[#F8FAFD]/95 backdrop-blur-md shadow-xs">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 lg:px-8">
        
        {/* Strictly 1 Single Clean Row Header */}
        <div className="flex items-center justify-between h-16 gap-1.5 sm:gap-3">
          
          {/* Left: School Identity */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#0061A4] text-white flex items-center justify-center shadow-md shadow-blue-600/20 shrink-0 transition-transform duration-200 hover:scale-105">
              <GraduationCap className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
            </div>
            <div className="hidden xs:block">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm sm:text-base text-[#001D36] tracking-tight whitespace-nowrap">
                  SMAN 1 BATU
                </span>
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#D1E4FF] text-[#001D36]">
                  Informatika
                </span>
              </div>
              <p className="text-[10px] text-[#535F70] font-medium hidden md:block leading-none">
                Pemrograman Dasar Python
              </p>
            </div>
          </div>

          {/* Center: Navigation Buttons (1 baris saja, tanpa border, tanpa background container, eye-catching) */}
          <nav className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {!hideMaterial && (
              <button
                onClick={() => setActiveTab('curriculum')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 active:scale-95 cursor-pointer relative ${
                  activeTab === 'curriculum'
                    ? 'text-[#0061A4] font-bold bg-[#D1E4FF]/40 after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.75 after:bg-[#0061A4] after:rounded-full'
                    : 'text-slate-600 hover:text-[#0061A4] hover:bg-slate-100/70'
                }`}
              >
                <BookOpen className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${activeTab === 'curriculum' ? 'text-[#0061A4]' : 'text-slate-500'}`} />
                <span className="hidden sm:inline">Materi & Kuis</span>
                <span className="sm:hidden">Materi</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('playground')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 active:scale-95 cursor-pointer relative ${
                activeTab === 'playground'
                  ? 'text-[#0061A4] font-bold bg-[#D1E4FF]/40 after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.75 after:bg-[#0061A4] after:rounded-full'
                  : 'text-slate-600 hover:text-[#0061A4] hover:bg-slate-100/70'
              }`}
            >
              <Code2 className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${activeTab === 'playground' ? 'text-[#0061A4]' : 'text-slate-500'}`} />
              <span className="hidden sm:inline">Compiler Python</span>
              <span className="sm:hidden">Compiler</span>
            </button>

            {!hideMaterial && (
              <button
                onClick={() => setActiveTab('certificate')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 active:scale-95 cursor-pointer relative ${
                  activeTab === 'certificate'
                    ? 'text-[#0061A4] font-bold bg-[#D1E4FF]/40 after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.75 after:bg-[#0061A4] after:rounded-full'
                    : 'text-slate-600 hover:text-[#0061A4] hover:bg-slate-100/70'
                }`}
              >
                <Award className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${activeTab === 'certificate' ? 'text-[#0061A4]' : 'text-slate-500'}`} />
                <span className="hidden sm:inline">Rapor / Sertifikat</span>
                <span className="sm:hidden">Rapor</span>
                {isCourseCompleted && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
                )}
              </button>
            )}
          </nav>

          {/* Right Action Cluster: Notifikasi Tuntas, Pelanggaran Merah, Fullscreen, Profile, Logout */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            
            {/* Notifikasi Sudah Menyelesaikan Berapa Bab (Tanpa Border) */}
            {!hideMaterial && (
              <button
                onClick={() => setActiveTab('curriculum')}
                title={`Progres Materi: ${completedCount} dari ${totalCount} Bab Selesai`}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl font-bold text-xs text-emerald-800 hover:bg-emerald-50/80 transition-all duration-200 active:scale-95 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                <span className="hidden lg:inline font-semibold">Tuntas:</span>
                <span className="px-1.5 py-0.5 rounded-full font-mono text-[10px] sm:text-[11px] font-black bg-emerald-100 text-emerald-800">
                  {completedCount}/{totalCount}
                </span>
              </button>
            )}

            {/* Pelanggaran Menu (WARNA MERAH KHUSUS - Tanpa Border) */}
            <button
              onClick={onOpenViolationLog}
              title="Menu Pelanggaran Siswa - Klik untuk melihat riwayat audit"
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xs shadow-md shadow-red-600/25 transition-all duration-200 active:scale-95 cursor-pointer group shrink-0"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                {totalViolations > 0 ? (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                  </>
                ) : (
                  <span className="inline-flex rounded-full h-2 w-2 bg-red-200"></span>
                )}
              </span>

              <ShieldAlert className="w-3.5 h-3.5 text-white shrink-0 group-hover:rotate-12 transition-transform" />
              
              <span className="hidden lg:inline font-semibold text-[11px]">Pelanggaran:</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white text-red-700 font-black font-mono text-[10px] sm:text-[11px] shadow-xs">
                {totalViolations}
              </span>
            </button>

            {/* Fullscreen Toggle (Tanpa Border) */}
            <button
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Layar Penuh Aktif' : 'Aktifkan Layar Penuh (Wajib)'}
              className={`flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 active:scale-95 cursor-pointer shrink-0 ${
                isFullscreen
                  ? 'text-slate-700 hover:text-[#0061A4] hover:bg-blue-50/70'
                  : 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs animate-pulse rounded-full px-2'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden xl:inline">Layar Penuh</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Fullscreen</span>
                </>
              )}
            </button>

            {/* Student Profile Button (Tanpa Border) */}
            <div className="relative shrink-0">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-1.5 p-1 sm:px-2 sm:py-1 rounded-full hover:bg-slate-100/80 transition-all cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-[#0061A4] text-white text-xs font-bold flex items-center justify-center shadow-xs">
                  {student.name.charAt(0).toUpperCase()}
                </div>
                <div className="hidden xl:block text-left text-xs leading-tight">
                  <p className="font-bold text-[#001D36] truncate max-w-[90px]">
                    {student.name}
                  </p>
                  <p className="text-[#535F70] text-[10px]">{student.className}</p>
                </div>
                <ChevronDown className="w-3 h-3 text-[#535F70] hidden sm:block" />
              </button>

              {/* Profile Dropdown Menu */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl p-3 z-50 animate-in fade-in duration-150">
                  <div className="pb-2.5 mb-2 border-b border-slate-100 px-1">
                    <p className="text-xs text-slate-500 font-medium">Siswa Terdaftar</p>
                    <p className="text-sm font-bold text-[#001D36] truncate">{student.name}</p>
                    <p className="text-xs text-[#0061A4] font-semibold">Kelas: {student.className}</p>
                    {student.nisn && (
                      <p className="text-[11px] text-slate-500 mt-0.5">NISN: {student.nisn}</p>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onOpenViolationLog();
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 flex items-center justify-between mb-1 cursor-pointer"
                  >
                    <span>Log Pelanggaran</span>
                    <span className="font-bold font-mono px-1.5 py-0.5 bg-red-100 rounded-md">
                      {totalViolations}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onLogout();
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-red-700 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-red-500" />
                    <span>Keluar / Ganti Siswa</span>
                  </button>
                </div>
              )}
            </div>

            {/* Logout Shortcut Button */}
            <button
              onClick={onLogout}
              title="Keluar / Ganti Siswa"
              className="p-1.5 sm:p-2 rounded-full text-[#535F70] hover:text-red-600 hover:bg-red-50 transition-all duration-200 active:scale-95 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

          </div>

        </div>

      </div>
    </header>
  );
};
