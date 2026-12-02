import { useEffect, useRef } from 'react';
import {
  IDLE_TIMEOUT_MS,
  getLastActivityTimestamp,
  touchStudentActivity,
} from '../utils/sessionStorage';

interface UseIdleTimeoutOptions {
  isActive: boolean;
  timeoutMs?: number;
  onTimeout: () => void;
}

export function useIdleTimeout({
  isActive,
  timeoutMs = IDLE_TIMEOUT_MS,
  onTimeout,
}: UseIdleTimeoutOptions) {
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  const lastActivityRef = useRef<number>(getLastActivityTimestamp() ?? Date.now());
  const hasTriggeredRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isActive) {
      hasTriggeredRef.current = false;
      return;
    }

    const stored = getLastActivityTimestamp();
    const now = Date.now();
    lastActivityRef.current = stored ?? now;
    if (stored === null) {
      touchStudentActivity(now);
    }
    hasTriggeredRef.current = false;

    const triggerIfExpired = () => {
      if (hasTriggeredRef.current) return;
      const elapsed = Date.now() - lastActivityRef.current;
      if (elapsed >= timeoutMs) {
        hasTriggeredRef.current = true;
        onTimeoutRef.current();
      }
    };

    // Immediate check on mount/activation
    triggerIfExpired();

    let lastWriteTs = 0;
    const handleActivity = () => {
      if (hasTriggeredRef.current) return;
      const current = Date.now();
      // If already idle past timeout before this interaction, expire immediately
      if (current - lastActivityRef.current >= timeoutMs) {
        hasTriggeredRef.current = true;
        onTimeoutRef.current();
        return;
      }
      lastActivityRef.current = current;
      if (current - lastWriteTs >= 10_000) {
        lastWriteTs = current;
        touchStudentActivity(current);
      }
    };

    const handleVisibilityOrFocus = () => {
      triggerIfExpired();
    };

    const events: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
    ];

    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));
    window.addEventListener('input', handleActivity, { passive: true });
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const intervalId = window.setInterval(triggerIfExpired, 15_000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      window.removeEventListener('input', handleActivity);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [isActive, timeoutMs]);
}
