import React from 'react';
import { ViolationRecord } from '../types';
import { AlertTriangle, Maximize2, ShieldAlert } from 'lucide-react';

interface ViolationModalProps {
  alert: ViolationRecord | null;
  totalViolations: number;
  onDismissAndFullscreen: () => void;
}

export const ViolationModal: React.FC<ViolationModalProps> = ({
  alert,
  totalViolations,
  onDismissAndFullscreen,
}) => {
  if (!alert) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#FFF] border-2 border-red-500 rounded-[32px] p-6 sm:p-8 shadow-2xl relative text-center">
        
        {/* Pulsing Alert Icon */}
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4 animate-bounce">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-100 text-red-700 mb-2">
          Peringatan Disiplin Ujian / Belajar
        </span>

        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          Terdeteksi Pelanggaran Sistem!
        </h3>

        {/* Violation Description */}
        <div className="mt-3 p-4 rounded-2xl bg-red-50 border border-red-200 text-left">
          <p className="text-sm font-semibold text-red-900 mb-1 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-red-600" />
            <span>Keterangan Kejadian:</span>
          </p>
          <p className="text-xs text-red-700 leading-relaxed">{alert.description}</p>
          <p className="text-[11px] text-red-500 mt-2 font-mono">
            Waktu: {alert.timestamp} WIB
          </p>
        </div>

        {/* Counter Badge */}
        <div className="my-4 flex items-center justify-center gap-2 text-xs font-semibold text-gray-700">
          <span>Total Pelanggaran Tercatat:</span>
          <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white font-mono text-sm font-bold">
            {totalViolations} Kali
          </span>
        </div>

        <p className="text-xs text-gray-500 mb-6">
          Catatan pelanggaran akan tersimpan permanen pada lembar evaluasi dan rapor siswa yang diserahkan kepada guru pengampu Informatika SMAN 1 Batu.
        </p>

        {/* Action Button */}
        <button
          onClick={onDismissAndFullscreen}
          className="w-full h-13 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-500/30 transition-all duration-200 active:scale-95 cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
          <span>Kembali ke Layar Penuh & Lanjutkan</span>
        </button>
      </div>
    </div>
  );
};
