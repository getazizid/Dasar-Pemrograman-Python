import { useEffect, useState, useCallback, useRef } from 'react';
import { ViolationRecord } from '../types';

interface UseExamSecurityProps {
  isActive: boolean;
  onViolation?: (record: ViolationRecord) => void;
}

export function useExamSecurity({ isActive, onViolation }: UseExamSecurityProps) {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [violations, setViolations] = useState<ViolationRecord[]>(() => {
    try {
      const saved = localStorage.getItem('pysmanaba_violations');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [activeAlert, setActiveAlert] = useState<ViolationRecord | null>(null);

  const lastViolationTimeRef = useRef<number>(0);

  // Play auditory warning beep via Web Audio API without needing external mp3 files
  const playWarningBeep = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      osc.frequency.exponentialRampToValueAtTime(330, ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch {
      // Audio context might be restricted before first interaction
    }
  }, []);

  // Record a violation with a debounce of 1.5 seconds to prevent spamming multiple identical events
  const recordViolation = useCallback(
    (type: ViolationRecord['type'], description: string) => {
      if (!isActive) return;

      const now = Date.now();
      if (now - lastViolationTimeRef.current < 1500) {
        return; // debounce
      }
      lastViolationTimeRef.current = now;

      const newRecord: ViolationRecord = {
        id: `viol-${now}-${Math.random().toString(36).substr(2, 5)}`,
        timestamp: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        type,
        description,
      };

      setViolations((prev) => {
        const updated = [newRecord, ...prev];
        try {
          localStorage.setItem('pysmanaba_violations', JSON.stringify(updated));
        } catch {
          // ignore storage error
        }
        return updated;
      });

      setActiveAlert(newRecord);
      playWarningBeep();
      onViolation?.(newRecord);
    },
    [isActive, onViolation, playWarningBeep]
  );

  // Fullscreen helper
  const enterFullscreen = useCallback(async () => {
    try {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if ((docEl as any).webkitRequestFullscreen) {
        await (docEl as any).webkitRequestFullscreen();
      } else if ((docEl as any).msRequestFullscreen) {
        await (docEl as any).msRequestFullscreen();
      }
      setIsFullscreen(true);
      return true;
    } catch (err) {
      console.warn('Gagal masuk mode layar penuh:', err);
      return false;
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    try {
      if (document.exitFullscreen && document.fullscreenElement) {
        await document.exitFullscreen();
      }
      setIsFullscreen(false);
    } catch {
      // ignore
    }
  }, []);

  // Monitor Fullscreen status
  useEffect(() => {
    const checkFullscreenState = () => {
      const inFullscreen = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );

      setIsFullscreen(inFullscreen);

      if (isActive && !inFullscreen) {
        recordViolation(
          'FULLSCREEN_EXIT',
          'Siswa terdeteksi keluar dari Mode Layar Penuh (Full Screen) aplikasi ujian/belajar.'
        );
      }
    };

    document.addEventListener('fullscreenchange', checkFullscreenState);
    document.addEventListener('webkitfullscreenchange', checkFullscreenState);
    document.addEventListener('mozfullscreenchange', checkFullscreenState);

    return () => {
      document.removeEventListener('fullscreenchange', checkFullscreenState);
      document.removeEventListener('webkitfullscreenchange', checkFullscreenState);
      document.removeEventListener('mozfullscreenchange', checkFullscreenState);
    };
  }, [isActive, recordViolation]);

  // Monitor Tab visibility & Window blur (leaving app or opening other apps)
  useEffect(() => {
    if (!isActive) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation(
          'TAB_SWITCH',
          'Siswa terdeteksi berpindah tab browser atau meminimalkan jendela aplikasi belajar.'
        );
      }
    };

    const handleWindowBlur = () => {
      // Trigger if window lost focus (e.g., opened another program / alt-tab)
      if (document.visibilityState === 'visible') {
        recordViolation(
          'APP_BLUR',
          'Siswa terdeteksi membuka aplikasi lain di luar browser atau kehilangan fokus jendela.'
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [isActive, recordViolation]);

  // Prevent right-click and dangerous shortcuts
  useEffect(() => {
    if (!isActive) return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordViolation(
        'RESTRICTED_KEY',
        'Klik kanan (Inspect / Context Menu) dibatasi selama mode belajar aktif.'
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Disallow F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U'))
      ) {
        e.preventDefault();
        recordViolation('RESTRICTED_KEY', `Tombol pintas pengembang (${e.key}) dilarang.`);
      }

      // Warn on Esc if in fullscreen
      if (e.key === 'Escape') {
        recordViolation(
          'FULLSCREEN_EXIT',
          'Tombol Escape ditekan untuk keluar dari mode layar penuh.'
        );
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive, recordViolation]);

  const dismissAlert = useCallback(() => {
    setActiveAlert(null);
  }, []);

  const resetViolations = useCallback(() => {
    setViolations([]);
    localStorage.removeItem('pysmanaba_violations');
  }, []);

  return {
    isFullscreen,
    violations,
    activeAlert,
    enterFullscreen,
    exitFullscreen,
    dismissAlert,
    resetViolations,
  };
}
