import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { getProjects, getCategories, getSiteConfig, updateSiteConfig } from '../lib/api';
import { db } from '../lib/firebase';
import { doc, getDocFromServer } from 'firebase/firestore';
import { SiteContent, HistoryEntry } from '../types';
import { INITIAL_CONTENT } from '../constants';

interface ContentContextType {
  content: SiteContent;
  updateContent: (newContent: SiteContent, isPublish?: boolean) => void;
  resetContent: () => void;
  history: HistoryEntry[];
  restoreHistory: (id: string) => void;
  isOfflineMode: boolean;
  toggleOfflineMode: () => void;
}

const SiteContext = createContext<ContentContextType | undefined>(undefined);

const sanitizeMediaForStorage = (obj: any): any => {
  if (typeof obj !== 'object' || obj === null) return obj;
  if (Array.isArray(obj)) return obj.map(item => sanitizeMediaForStorage(item));
  const newObj: any = {};
  for (const key in obj) {
    let val = obj[key];
    if (typeof val === 'string' && (val.startsWith('data:') || val.startsWith('blob:'))) {
      val = ""; 
    } else if (typeof val === 'object') {
      val = sanitizeMediaForStorage(val);
    }
    newObj[key] = val;
  }
  return newObj;
};

export const ContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [content, setContent] = useState<SiteContent>(INITIAL_CONTENT);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState(() => {
    return localStorage.getItem('firebase_offline_mode') === 'true';
  });

  const loadData = useCallback(async () => {
    if (isOfflineMode) {
      setContent(INITIAL_CONTENT);
      setIsLoaded(true);
      return;
    }

    try {
      // 1. Connectivity test using getDocFromServer
      try {
        await getDocFromServer(doc(db, 'site_config', 'main'));
      } catch (testError) {
        console.error("Firebase connectivity test failed:", testError);
        if (testError instanceof Error && testError.message.includes('the client is offline')) {
          setError("Network Connection Blocked: Your browser is unable to reach Firebase Firestore. This is common with Ad-blockers or corporate firewalls.");
        }
      }

      let baseContent = JSON.parse(JSON.stringify(INITIAL_CONTENT));

      // 2. Load site configuration
      const configData = await getSiteConfig();
      if (configData) {
        baseContent = configData;
      } else {
        // 3. Fallback to separate collections if site_config is empty
        const [projectsData, categoriesData] = await Promise.all([
          getProjects(),
          getCategories()
        ]);

        if (projectsData && projectsData.length > 0) {
          baseContent.portfolio = projectsData.map((p: any) => ({
            id: p.id,
            imageUrl: p.imageUrl,
            title: p.title || 'Portfolio Project',
            bookType: p.bookType || 'Paperback',
            description: p.description || '',
            category: p.category || 'All',
            isHidden: !!p.isHidden
          }));
        }

        if (categoriesData && categoriesData.length > 0) {
          baseContent.kdpCategories = categoriesData.map((c: any) => ({
            id: c.id,
            title: c.title,
            imageUrl: c.imageUrl,
            description: c.description,
            isHidden: !!c.isHidden
          }));
        }
      }

      setContent(baseContent);
    } catch (err) {
      console.error("Data load failure:", err);
      setError("A critical error occurred while loading site data from Firebase.");
    } finally {
      setIsLoaded(true);
    }
  }, [isOfflineMode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleOfflineMode = () => {
    const newMode = !isOfflineMode;
    setIsOfflineMode(newMode);
    localStorage.setItem('firebase_offline_mode', newMode.toString());
    if (newMode) {
      setError(null);
      setContent(INITIAL_CONTENT);
    } else {
      loadData();
    }
  };


  const updateContent = async (newContent: SiteContent, isPublish: boolean = false) => {
    const cleanContent = sanitizeMediaForStorage(newContent);
    setContent(cleanContent);
    
    if (isPublish && !isOfflineMode) {
      try {
        await updateSiteConfig(cleanContent);
      } catch (e) {
        console.warn("Failed to publish content to Firebase:", e);
        setError("Publish Failed: Unable to save changes to Firebase.");
      }
    }
  };

  const restoreHistory = (id: string) => {
    const entry = history.find(h => h.id === id);
    if (entry) {
      try {
        const restored = sanitizeMediaForStorage(JSON.parse(entry.content));
        setContent(restored);
        updateContent(restored, false);
      } catch (e) {
        console.error("Failed to restore version", e);
      }
    }
  };

  const resetContent = () => {
    if (window.confirm("CRITICAL: Reset all site content to defaults? This will clear all data in Firebase.")) {
      setContent(INITIAL_CONTENT);
      updateContent(INITIAL_CONTENT, true);
    }
  };

  return (
    <SiteContext.Provider value={{ 
      content, 
      updateContent, 
      resetContent, 
      history, 
      restoreHistory,
      isOfflineMode,
      toggleOfflineMode
    }}>
      {error && !isOfflineMode && (
        <div className="fixed bottom-4 left-4 right-4 z-[9999] bg-red-600 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center justify-between animate-fade-in border-2 border-red-400">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-red-700 rounded-full flex items-center justify-center flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <div>
              <p className="font-bold text-lg">Database Connection Issue</p>
              <p className="text-sm opacity-90 leading-tight max-w-md">{error}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={toggleOfflineMode}
              className="px-4 py-2 bg-red-700 text-white rounded-lg font-bold hover:bg-red-800 transition-colors border border-red-500"
            >
              Work Offline
            </button>
            <button 
              onClick={() => { setError(null); loadData(); }} 
              className="px-4 py-2 bg-white text-red-600 rounded-lg font-bold hover:bg-red-50 transition-colors shadow-sm"
            >
              Retry
            </button>
            <button 
              onClick={() => setError(null)} 
              className="p-2 hover:bg-red-700 rounded-lg transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>
      )}
      {children}
    </SiteContext.Provider>
  );
};

export const useContent = () => {
  const context = useContext(SiteContext);
  if (!context) throw new Error('useContent must be used within a ContentProvider');
  return context;
};