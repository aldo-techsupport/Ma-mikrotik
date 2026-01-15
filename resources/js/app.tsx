import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initializeTheme } from './hooks/use-appearance';
import { ToastProvider, useToast } from './hooks/use-toast';
import { Toast, ToastContainer } from './components/ui/toast';

const appName = import.meta.env.VITE_APP_NAME || 'Mikrotik Dashboard';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(
            `./pages/${name}.tsx`,
            import.meta.glob('./pages/**/*.tsx'),
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);

        const AppWithToast = () => {
            const { toasts, removeToast } = useToast();
            
            return (
                <>
                    <App {...props} />
                    <ToastContainer>
                        {toasts.map((toast) => (
                            <Toast
                                key={toast.id}
                                {...toast}
                                onClose={() => removeToast(toast.id)}
                            />
                        ))}
                    </ToastContainer>
                </>
            );
        };

        root.render(
            <StrictMode>
                <ToastProvider>
                    <AppWithToast />
                </ToastProvider>
            </StrictMode>,
        );
    },
    progress: {
        color: '#ef4444',
    },
});

// This will set light / dark mode on load...
initializeTheme();
