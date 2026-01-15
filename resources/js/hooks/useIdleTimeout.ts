import { useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';

interface UseIdleTimeoutOptions {
  timeout?: number; // in milliseconds
  onIdle?: () => void;
}

export function useIdleTimeout(options: UseIdleTimeoutOptions = {}) {
  const { timeout = 10 * 60 * 1000, onIdle } = options;
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  const resetTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      // Auto logout on idle
      if (onIdle) {
        onIdle();
      } else {
        router.post('/logout', undefined, {
          onSuccess: () => {
            window.location.href = '/login';
          },
        });
      }
    }, timeout);
  };

  useEffect(() => {
    // Events that reset the idle timer
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
    ];

    // Reset timer on any user activity
    events.forEach((event) => {
      document.addEventListener(event, resetTimer);
    });

    // Start the timer
    resetTimer();

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      events.forEach((event) => {
        document.removeEventListener(event, resetTimer);
      });
    };
  }, [timeout]);

  return { resetTimer };
}
