import * as React from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import Lottie from 'lottie-react';

// Import Lottie animations
import successAnimation from '@/assets/lottie/success.json';
import errorAnimation from '@/assets/lottie/error.json';
import infoAnimation from '@/assets/lottie/info.json';

export interface ToastProps {
  id: string;
  title?: string;
  description?: string;
  variant?: 'default' | 'success' | 'error';
  onClose: () => void;
}

const getAnimation = (variant: string) => {
  switch (variant) {
    case 'success':
      return successAnimation;
    case 'error':
      return errorAnimation;
    default:
      return infoAnimation;
  }
};

export const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  ({ id, title, description, variant = 'default', onClose }, ref) => {
    const [isVisible, setIsVisible] = React.useState(false);

    React.useEffect(() => {
      // Trigger animation
      setTimeout(() => setIsVisible(true), 10);

      const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(onClose, 300); // Wait for exit animation
      }, 3000);

      // Handle Escape key
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setIsVisible(false);
          setTimeout(onClose, 300);
        }
      };

      document.addEventListener('keydown', handleEscape);

      return () => {
        clearTimeout(timer);
        document.removeEventListener('keydown', handleEscape);
      };
    }, [onClose]);

    const handleClose = () => {
      setIsVisible(false);
      setTimeout(onClose, 300);
    };

    return (
      <>
        {/* Backdrop */}
        <div
          className={cn(
            'fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 z-50',
            isVisible ? 'opacity-100' : 'opacity-0'
          )}
          onClick={handleClose}
        />

        {/* Toast Popup */}
        <div
          ref={ref}
          className={cn(
            'fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50',
            'pointer-events-auto flex flex-col items-center justify-center',
            'w-[90vw] max-w-sm rounded-2xl border p-6 shadow-2xl',
            'transition-all duration-300 ease-out',
            isVisible ? 'scale-100 opacity-100' : 'scale-75 opacity-0',
            {
              'border-green-500/50 bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-50':
                variant === 'success',
              'border-red-500/50 bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-50':
                variant === 'error',
              'border-blue-500/50 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-50':
                variant === 'default',
            }
          )}
        >
          {/* Close Button */}
          <button
            onClick={handleClose}
            className="absolute right-3 top-3 rounded-full p-1.5 opacity-70 transition-all hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-offset-2"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Lottie Animation */}
          <div className="mb-4">
            <Lottie
              animationData={getAnimation(variant)}
              loop={false}
              style={{ width: 80, height: 80 }}
            />
          </div>

          {/* Content */}
          <div className="text-center space-y-2">
            {title && (
              <div className="text-lg font-bold">{title}</div>
            )}
            {description && (
              <div className="text-sm opacity-90">{description}</div>
            )}
          </div>
        </div>
      </>
    );
  }
);

Toast.displayName = 'Toast';

export const ToastContainer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <>
      {children}
    </>
  );
};
