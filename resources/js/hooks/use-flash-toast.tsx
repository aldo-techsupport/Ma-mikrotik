import { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { useToast } from './use-toast';

interface FlashMessages {
  success?: string;
  error?: string;
  errors?: Record<string, string[]>;
}

interface PageProps extends Record<string, any> {
  flash: FlashMessages;
}

export function useFlashToast() {
  const { flash } = usePage<PageProps>().props;
  const { addToast } = useToast();

  useEffect(() => {
    // Handle success message
    if (flash?.success) {
      addToast({
        title: 'Berhasil!',
        description: flash.success,
        variant: 'success',
      });
    }

    // Handle error message
    if (flash?.error) {
      addToast({
        title: 'Error!',
        description: flash.error,
        variant: 'error',
      });
    }

    // Handle validation errors
    if (flash?.errors && Object.keys(flash.errors).length > 0) {
      const errorMessages = Object.values(flash.errors)
        .flat()
        .join(', ');
      
      addToast({
        title: 'Validation Error',
        description: errorMessages,
        variant: 'error',
      });
    }
  }, [flash, addToast]);
}
