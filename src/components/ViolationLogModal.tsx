import React from 'react';
import { ViolationRecord } from '../types';
import { ShieldAlert, X, Clock, AlertTriangle, RotateCcw } from 'lucide-react';

interface ViolationLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  violations: ViolationRecord[];
  onReset?: () => void;
}

export const ViolationLogModal: React.FC<ViolationLogModalProps> = ({
  isOpen,
  onClose,
  violations,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white border border-[#D7E3F8] rounded-[32px] p-6 sm:p-8 shadow-2xl relative">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#001D36]">
                Log Pelanggaran Disiplin Siswa
              </h3>
              <p className="text-xs text-[#535F70]">
                Catatan real-time pengawasan sistem anti-kecurangan
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="my-5 max-h-80 overflow-y-auto space-y-2.5 pr-1">
          {violations.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                ✓
              </div>
              <p className="text-sm font-bold text-emerald-800">Tidak Ada Pelanggaran!</p>
              <p className="text-xs text-slate-500 mt-1">
                Siswa senantiasa berada dalam mode layar penuh tanpa berpindah tab.
              </p>
            </div>
          ) : (
            violations.map((v, i) => (
              <div
                key={v.id || i}
                className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-red-800 font-bold">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                    <span>
                      Pelanggaran #{violations.length - i}: {v.type}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-red-600 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {v.timestamp}
                  </span>
                </div>
                <p className="text-red-700 leading-relaxed">{v.description}</p>
              </div>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Total Tercatat: <strong>{violations.length} Kejadian</strong>
          </span>

          <div className="flex items-center gap-2">
            {onReset && violations.length > 0 && (
              <button
                onClick={onReset}
                title="Hanya oleh Guru Pengawas"
                className="px-3 py-1.5 rounded-full text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Log (Guru)</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-[#0061A4] text-white font-bold hover:bg-[#004e84] transition-all"
            >
              Tutup
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
