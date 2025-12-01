import React, { useState, useEffect } from 'react';
import { Search, Settings as SettingsIcon } from 'lucide-react';
import { GSTRecord, FetchStatus, DBConfig } from './types';
import * as storageService from './services/storageService';
import * as geminiService from './services/geminiService';
import ResultCard from './components/ResultCard';
import DatabaseTable from './components/DatabaseTable';
import SettingsModal from './components/SettingsModal';

const App: React.FC = () => {
  const normalizeSearchTerm = (value: string) => {
    return value
      .split(/\s{2,}/)
      .map(part => part.trim())
      .filter(Boolean)
      .join('; ');
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState<GSTRecord[]>([]);
  const [currentResult, setCurrentResult] = useState<GSTRecord | null>(null);
  const [status, setStatus] = useState<FetchStatus>('IDLE');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // API Key State
  const [apiKey, setApiKey] = useState<string>(() => {
    return localStorage.getItem('gemini_api_key') || '';
  });

  // Database Config State
  const [dbConfig, setDbConfig] = useState<DBConfig>(() => {
    const saved = localStorage.getItem('gst_db_config');
    return saved ? JSON.parse(saved) : {
      host: 'localhost',
      port: '5432',
      database: 'gst_master',
      user: 'postgres',
      password: ''
    };
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Load records on mount
  useEffect(() => {
    setRecords(storageService.getRecords());
  }, []);

  const handleSaveSettings = (key: string, config: DBConfig) => {
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
    
    setDbConfig(config);
    localStorage.setItem('gst_db_config', JSON.stringify(config));
  };

  const performSearch = async (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;

    const normalized = normalizeSearchTerm(trimmed);
    setSearchTerm(normalized);
    
    setStatus('LOADING');
    setErrorMsg(null);
    setCurrentResult(null);

    // 1. Check Postgres (gst_records / gst_related_possibilities) and local cache
    const cached = await storageService.fetchRecord(normalized);

    if (cached) {
      setTimeout(() => {
        const result: GSTRecord = { ...cached, source: 'DATABASE', timestamp: Date.now() };
        setCurrentResult(result);
        setStatus('SUCCESS');
      }, 400);
      return;
    }


    // 2. Cache Miss - Query AI
    try {
      const aiData = await geminiService.fetchGSTInfo(apiKey, normalized);
      
      const newRecord: GSTRecord = {
        id: crypto.randomUUID(),
        term: normalized,
        hsn: aiData.hsn,
        rate: aiData.rate,
        description: aiData.description,
        reasoning: aiData.reasoning,
        source: 'AI_GENERATED',
        timestamp: Date.now(),
        
        // Metadata
        certaintyScore: aiData.certaintyScore,
        sourceCitation: aiData.sourceCitation,
        sourceUrl: aiData.sourceUrl,
        effectiveDate: aiData.effectiveDate,

        // Ambiguity & Variants
        isAmbiguous: aiData.isAmbiguous,
        clarifyingQuestion: aiData.clarifyingQuestion,
        options: aiData.options,
        relatedPossibilities: aiData.relatedPossibilities
      };

      // 3. Update State & Database
      setCurrentResult(newRecord);
      storageService.saveRecord(newRecord);
      setRecords(storageService.getRecords());
      setStatus('SUCCESS');
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong.");
      setStatus('ERROR');
      if (err.message.includes("API Key")) {
        setIsSettingsOpen(true);
      }
    }
  };

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    performSearch(searchTerm);
  };

  const handleRefine = (refinement: string) => {
    // Append refinement to the current search term with a double-space boundary
    const newTerm = `${searchTerm}  ${refinement}`;
    setSearchTerm(newTerm);
    performSearch(newTerm);
  };

  const handleClearDB = () => {
    if (confirm("Are you sure you want to clear the local database?")) {
      storageService.clearRecords();
      setRecords([]);
      setCurrentResult(null);
      setStatus('IDLE');
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBFB] text-acutant-charcoal pb-20 selection:bg-acutant-red selection:text-white">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-100 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-1 group cursor-default">
             {/* Logo Representation based on Manual */}
            <div className="relative flex items-center">
              <span className="text-3xl font-bold tracking-tight text-acutant-charcoal">
                ACUTANT
              </span>
              <div className="h-1.5 w-1.5 bg-acutant-red rounded-full ml-1 mt-3"></div>
            </div>
          </div>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 text-gray-400 hover:text-acutant-red hover:bg-red-50 rounded transition-all"
            title="Settings"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        
        {/* Search Section */}
        <section className="text-center space-y-8">
          <div className="space-y-4">
            <h2 className="text-5xl font-bold text-acutant-charcoal tracking-tight">
              Precision-Led Compliance.
            </h2>
            <p className="text-xl text-gray-500 max-w-2xl mx-auto font-light">
              Expert GST classification and rates, backed by official citations and AI reasoning.
            </p>
          </div>

          <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400 group-focus-within:text-acutant-red transition-colors" />
            </div>
            <input
              type="text"
              className="block w-full pl-11 pr-32 py-4 bg-white border border-gray-200 text-acutant-charcoal placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-acutant-red focus:border-acutant-red rounded-none shadow-sm text-lg transition-all"
              placeholder="Enter product description (e.g., Ceramic Coffee Mug)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button
              type="submit"
              disabled={status === 'LOADING'}
              className="absolute right-2 top-2 bottom-2 px-6 bg-acutant-red hover:bg-[#C0302A] text-white font-medium transition-colors disabled:opacity-70 disabled:cursor-not-allowed rounded-none uppercase tracking-wide text-sm"
            >
              {status === 'LOADING' ? 'Searching...' : 'Search'}
            </button>
          </form>
        </section>

        {/* Results Section */}
        <div className="space-y-8">
          <ResultCard 
            record={currentResult} 
            status={status} 
            errorMsg={errorMsg}
            onRefine={handleRefine}
          />
        </div>

        {/* Database Section */}
        <section className="pt-8 border-t border-gray-100">
          <DatabaseTable records={records} onClear={handleClearDB} />
        </section>
      </main>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        apiKey={apiKey}
        dbConfig={dbConfig}
        onSave={handleSaveSettings}
      />
    </div>
  );
};

export default App;
