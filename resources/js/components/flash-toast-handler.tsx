import { useFlashToast } from '@/hooks/use-flash-toast';

/**
 * Component to handle flash messages from Laravel backend
 * Must be used inside Inertia page components or layouts
 */
export function FlashToastHandler() {
    useFlashToast();
    return null;
}
