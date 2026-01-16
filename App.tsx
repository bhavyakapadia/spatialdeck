import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Theme, CardData } from './types';
import { THEME_CONFIGS, PLACEHOLDER_DECK } from './constants';
import { Card } from './components/Card';
import { SpatialWrapper } from './components/SpatialWrapper';
import { Layers, Command, Ghost, Briefcase, ChevronLeft, ChevronRight, Upload, Loader2, AlertTriangle, XCircle } from 'lucide-react';
import { processExcelFile } from './utils/excelProcessor';
import { ChatProvider, useChat } from './context/ChatContext';
import { AIChatWindow } from './components/AIChatWindow';

import { EmptyState } from './components/EmptyState';

// ... imports

const DashboardContent: React.FC = () => {
  const [activeTheme, setActiveTheme] = useState<Theme>(Theme.CRYPTIX);
  // Start with empty deck to force user upload (Clean Session)
  const [deckData, setDeckData] = useState<CardData[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chat Context Hook
  const { setContextData, setRawData, setRegistry, registry } = useChat();

  // Sync deck data to AI context whenever it changes
  useEffect(() => {
    setContextData(deckData);
  }, [deckData, setContextData]);

  // Debug Mode State
  const [showDebug, setShowDebug] = useState(false);

  // Toggle Debug with Ctrl+D
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        setShowDebug(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const currentThemeConfig = THEME_CONFIGS[activeTheme];

  // Determine if we have data
  const hasData = deckData && deckData.length > 0;
  const currentData = hasData ? deckData[activeIndex] : null;

  const handleNext = useCallback(() => {
    if (!hasData) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % deckData.length);
  }, [deckData.length, hasData]);

  const handlePrev = useCallback(() => {
    if (!hasData) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + deckData.length) % deckData.length);
  }, [deckData.length, hasData]);

  // Handle File Upload (same as before) ...
  const [sessionId, setSessionId] = useState(0);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setValidationErrors([]); // Clear previous errors

    // Explicit Check for supported extensions
    const supportedExtensions = ['.xlsx', '.xls', '.csv'];
    const fileName = file.name.toLowerCase();
    const isSupported = supportedExtensions.some(ext => fileName.endsWith(ext));

    if (!isSupported) {
      setValidationErrors([`File type not supported. Please upload one of: ${supportedExtensions.join(', ')}`]);
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const result = await processExcelFile(file);

      if (!result.success) {
        if (result.validationErrors && result.validationErrors.length > 0) {
          setValidationErrors(result.validationErrors);
        } else if (result.error) {
          setValidationErrors([result.error]);
        }
        return; // Do not proceed
      }

      if (result.cards && result.cards.length > 0) {
        setDeckData(result.cards);
        setContextData(result.cards);
        setSessionId(prev => prev + 1); // Force re-render of deck by changing key

        // AI RAW DATA ACCESS: User requested ability to query the file directly.
        // We pass the raw rows. Warning: Large files might hit token limits, 
        // but Gemini 1.5 Flash has ~1M context, sufficient for most Excel sheets.
        setRawData(result.rawData);

        // METRIC REGISTRY
        if (result.registry) {
          setRegistry(result.registry);
        }

        setActiveIndex(0); // Reset to first card
      } else {
        throw new Error("No valid cards generated");
      }
    } catch (error) {
      console.error("Failed to process Excel:", error);
      setValidationErrors(["An unexpected error occurred while processing the file."]);
    } finally {
      setIsProcessing(false);
      // Reset input so same file can be selected again
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Navigation
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();

      // Theme Switching
      if (e.key === '1') setActiveTheme(Theme.CRYPTIX);
      if (e.key === '2') setActiveTheme(Theme.DREELIO);
      if (e.key === '3') setActiveTheme(Theme.FIZENS);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev]);

  const variants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 300 : -300,
      opacity: 0,
      z: -100,
      rotateY: dir > 0 ? 15 : -15,
    }),
    center: {
      x: 0,
      opacity: 1,
      z: 0,
      rotateY: 0,
      transition: {
        duration: 0.5,
        type: 'spring',
        stiffness: 100,
        damping: 20
      }
    },
    exit: (dir: number) => ({
      x: dir < 0 ? 300 : -300,
      opacity: 0,
      z: -100,
      rotateY: dir < 0 ? 15 : -15,
      transition: { duration: 0.3 }
    })
  };

  // ... imports

  // Simple Error Toast Component
  const ErrorToast = ({ errors, onClose }: { errors: string[], onClose: () => void }) => {
    if (errors.length === 0) return null;
    return (
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        className="fixed bottom-10 right-10 z-[100] bg-slate-900 border border-red-500/30 p-4 rounded-xl shadow-2xl max-w-sm"
      >
        <div className="flex items-start gap-3">
          <div className="bg-red-500/20 p-2 rounded-lg text-red-400">
            <AlertTriangle size={20} />
          </div>
          <div className="flex-1">
            <h4 className="font-bold text-white text-sm mb-1">Import Failed</h4>
            <ul className="space-y-1">
              {errors.map((e, i) => (
                <li key={i} className="text-xs text-red-200/80 leading-relaxed">• {e}</li>
              ))}
            </ul>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <XCircle size={18} />
          </button>
        </div>
      </motion.div>
    );
  };

  return (
    <div className={`w-screen h-screen flex flex-col ${currentThemeConfig.bg} transition-colors duration-700 overflow-hidden font-sans text-white`}>

      {/* Debug Overlay */}
      {showDebug && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md p-10 overflow-auto font-mono text-xs text-green-400">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white">SpatialDeck Debug Console</h2>
            <button onClick={() => setShowDebug(false)} className="text-white hover:text-red-400">Close [Esc]</button>
          </div>
          <div className="grid grid-cols-2 gap-8">
            <div>
              <h3 className="text-white font-bold mb-2 border-b border-white/20 pb-2">Metric Registry</h3>
              <pre className="bg-black/50 p-4 rounded-xl border border-white/10 overflow-x-auto">
                {JSON.stringify(registry, null, 2)}
              </pre>
            </div>
            <div>
              <h3 className="text-white font-bold mb-2 border-b border-white/20 pb-2">Deck State</h3>
              <div className="space-y-2">
                <div>Active Index: {activeIndex}</div>
                <div>Session ID: {sessionId}</div>
                <div>Total Cards: {deckData.length}</div>
                <h4 className="mt-4 text-white/50">Card IDs:</h4>
                <ul className="list-disc pl-4">
                  {deckData.map(c => (
                    <li key={c.id}>
                      <span className="text-white">{c.id}</span>: {c.title}
                      {c.isPlaceholder ? <span className="text-yellow-400 ml-2">[PLACEHOLDER]</span> : ''}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Error Toast */}
      <AnimatePresence>
        {validationErrors.length > 0 && (
          <ErrorToast errors={validationErrors} onClose={() => setValidationErrors([])} />
        )}
      </AnimatePresence>

      {/* Top Bar */}
      <header className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-50">
        <div className="flex items-center gap-2">
          {/* ... Logo same ... */}
          {/* (Redacted for brevity in replace block, assuming partial match or I will just target the render logic below) */}
        </div>

        {/* Action Center - Only show if we have data, otherwise the EmptyState is the main action */}
        {hasData && (
          <div className="flex items-center gap-4">
            {/* ... Hidden Input ... */}


            <motion.button onClick={triggerUpload} /* ... props ... */ className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-2 border border-white/10 backdrop-blur-md ${activeTheme === Theme.DREELIO ? 'bg-white text-slate-800 shadow-md' : 'bg-white/10 text-white hover:bg-white/20'}`}>
              {isProcessing ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
              <span className="hidden sm:inline">{isProcessing ? 'Thinking...' : 'Import Data'}</span>
            </motion.button>

            {/* Theme Switcher */}
            <div className="flex bg-black/20 backdrop-blur-md p-1 rounded-full gap-1 border border-white/10">
              <motion.button
                onClick={() => setActiveTheme(Theme.CRYPTIX)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-2 ${activeTheme === Theme.CRYPTIX ? 'bg-gray-800 text-cyan-400 shadow-lg' : 'text-gray-400 hover:text-white'}`}
              >
                <Ghost size={12} /> <span className="hidden lg:inline">Cryptix</span>
              </motion.button>
              <motion.button
                onClick={() => setActiveTheme(Theme.DREELIO)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-2 ${activeTheme === Theme.DREELIO ? 'bg-white text-indigo-600 shadow-lg' : 'text-gray-400 hover:text-white'}`}
              >
                <Command size={12} /> <span className="hidden lg:inline">Dreelio</span>
              </motion.button>
              <motion.button
                onClick={() => setActiveTheme(Theme.FIZENS)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-2 ${activeTheme === Theme.FIZENS ? 'bg-emerald-900 text-emerald-400 shadow-lg' : 'text-gray-400 hover:text-white'}`}
              >
                <Briefcase size={12} /> <span className="hidden lg:inline">Fizens</span>
              </motion.button>
            </div>
          </div>
        )}
      </header>

      {/* Hidden input needs to be somewhere if header is hidden on empty state. 
          Actually, let's keep the header always invisible? Or just the input.
          Let's put the input outside the condition so EmptyState can trigger it.
      */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".xlsx,.xls,.csv"
        className="hidden"
      />


      {/* Main Spatial Stage */}
      <main className="flex-1 relative flex items-center justify-center">

        {!hasData ? (
          <EmptyState onUpload={triggerUpload} />
        ) : (
          <>
            {/* Previous Arrow */}
            <motion.button onClick={handlePrev} className={`absolute left-8 z-50 p-3 rounded-full backdrop-blur-sm transition-colors hidden md:block ${activeTheme === Theme.DREELIO ? 'text-slate-600 hover:bg-black/5 hover:text-slate-900' : 'text-gray-400 hover:bg-white/10 hover:text-white'}`} whileHover={{ scale: 1.1, x: -5 }} whileTap={{ scale: 0.9 }}>
              <ChevronLeft size={36} strokeWidth={1.5} />
            </motion.button>

            <SpatialWrapper onNext={handleNext} onPrev={handlePrev}>
              <AnimatePresence initial={false} custom={direction} mode="wait">
                <motion.div
                  key={currentData?.id + activeTheme + sessionId}
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="w-full h-full absolute inset-0"
                >
                  {currentData && (
                    <Card
                      data={currentData}
                      theme={activeTheme}
                      config={currentThemeConfig}
                      onUploadTrigger={triggerUpload}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </SpatialWrapper>

            {/* Next Arrow */}
            <motion.button onClick={handleNext} className={`absolute right-8 z-50 p-3 rounded-full backdrop-blur-sm transition-colors hidden md:block ${activeTheme === Theme.DREELIO ? 'text-slate-600 hover:bg-black/5 hover:text-slate-900' : 'text-gray-400 hover:bg-white/10 hover:text-white'}`} whileHover={{ scale: 1.1, x: 5 }} whileTap={{ scale: 0.9 }}>
              <ChevronRight size={36} strokeWidth={1.5} />
            </motion.button>
          </>
        )}

      </main>

      {/* AIChat Integration */}
      <AIChatWindow />

      {/* Bottom Navigation / Controls */}
      {hasData && (
        <footer className="absolute bottom-10 left-0 w-full flex flex-col items-center justify-center gap-4 z-50 pointer-events-none">
          {/* ... Dots ... */}
          <div className="flex gap-2 pointer-events-auto">
            {deckData.map((_, idx) => (
              <motion.button
                key={idx}
                onClick={() => {
                  setDirection(idx > activeIndex ? 1 : -1);
                  setActiveIndex(idx);
                }}
                // ... styles ...
                className={`h-1.5 rounded-full transition-colors duration-300 ${idx === activeIndex ? 'w-8' : 'w-1.5'} ${/* theme logic */ ''}`}
              />
            ))}
          </div>
        </footer>
      )}

    </div>
  );
};

// Main App Wrapper
function App() {
  return (
    <ChatProvider>
      <DashboardContent />
    </ChatProvider>
  );
}

export default App;