import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';

export default function ToastDemo() {
  const { addToast } = useToast();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Toast dengan Lottie Animation
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Klik tombol di bawah untuk melihat notifikasi dengan animasi Lottie
          </p>
        </div>

        <div className="space-y-4">
          <Button
            onClick={() =>
              addToast({
                title: 'Berhasil!',
                description: 'Data berhasil disimpan ke database.',
                variant: 'success',
              })
            }
            className="w-full bg-green-600 hover:bg-green-700"
          >
            Tampilkan Success Toast
          </Button>

          <Button
            onClick={() =>
              addToast({
                title: 'Error!',
                description: 'Terjadi kesalahan saat memproses data.',
                variant: 'error',
              })
            }
            className="w-full bg-red-600 hover:bg-red-700"
          >
            Tampilkan Error Toast
          </Button>

          <Button
            onClick={() =>
              addToast({
                title: 'Informasi',
                description: 'Ini adalah notifikasi informasi.',
                variant: 'default',
              })
            }
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            Tampilkan Info Toast
          </Button>

          <Button
            onClick={() => {
              addToast({
                title: 'Multiple Toast Test',
                description: 'Toast pertama',
                variant: 'success',
              });
              setTimeout(() => {
                addToast({
                  title: 'Multiple Toast Test',
                  description: 'Toast kedua',
                  variant: 'error',
                });
              }, 500);
              setTimeout(() => {
                addToast({
                  title: 'Multiple Toast Test',
                  description: 'Toast ketiga',
                  variant: 'default',
                });
              }, 1000);
            }}
            className="w-full bg-purple-600 hover:bg-purple-700"
          >
            Tampilkan Multiple Toasts
          </Button>
        </div>
      </div>
    </div>
  );
}
