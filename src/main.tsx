import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initializeLevels, getLevels, getLevelSource, LEVELS } from '@/lib/levels';
import './styles/globals.css';

// Load turn system dev utilities (DEV mode only)
if (import.meta.env.DEV) {
  import('@/lib/dev/turnUtils');
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

/**
 * AppLoader - Handles async level initialization before rendering the app
 */
function AppLoader() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    initializeLevels()
      .then(() => {
        setIsReady(true);

        // Add debug utilities to window (DEV only)
        if (import.meta.env.DEV) {
          const w = window as any;
          w.levels = LEVELS;
          w.getLevels = getLevels;
          w.getLevelSource = getLevelSource;
          w.printLevels = () => {
            const source = getLevelSource();
            const levels = getLevels();
            console.log(`📦 Level System Info:`);
            console.log(`   Source: ${source}`);
            console.log(`   Count: ${levels.length}`);
            console.log(`   Levels:`, levels.map(l => ({ id: l.id, title: l.title })));
            return { source, count: levels.length, levels };
          };
          console.log('💡 Debug commands available:');
          console.log('   window.levels - Access LEVELS array');
          console.log('   printLevels() - Print level info');
        }
      })
      .catch((err) => {
        console.error('Failed to initialize levels:', err);
        setError(err);
        // Still set ready to true - the provider will fall back to TypeScript levels
        setIsReady(true);
      });
  }, []);

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-gray-900 text-white">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">⚠️ Level Loading Warning</h1>
          <p className="text-gray-400 mb-4">
            Failed to load JSON levels. Using TypeScript levels instead.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!isReady) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-gray-900 text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-gray-400">Loading levels...</p>
        </div>
      </div>
    );
  }

  return <App />;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppLoader />
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
