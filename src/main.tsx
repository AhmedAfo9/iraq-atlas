import {createRoot} from 'react-dom/client';
import { useCallback, useState } from 'react';
import App from './App.tsx';
import { SplashScreen } from './components/SplashScreen';
import './index.css';

function Root() {
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);

  return (
    <>
      <App />
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Root />);

// Cache the compiled shell so the atlas remains usable after the first visit.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline support is an enhancement; the app remains usable if registration is blocked.
    });
  });
}
