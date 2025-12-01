import React, { useState, useEffect } from 'react';
import { X, Key, Save, Database, Server } from 'lucide-react';
import { DBConfig } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  dbConfig: DBConfig;
  onSave: (apiKey: string, dbConfig: DBConfig) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, apiKey, dbConfig, onSave }) => {
  const [localApiKey, setLocalApiKey] = useState(apiKey);
  const [localDbConfig, setLocalDbConfig] = useState<DBConfig>(dbConfig);

  useEffect(() => {
    setLocalApiKey(apiKey);
    setLocalDbConfig(dbConfig);
  }, [apiKey, dbConfig, isOpen]);

  const handleDbChange = (field: keyof DBConfig, value: string) => {
    setLocalDbConfig(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = () => {
    onSave(localApiKey, localDbConfig);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-acutant-charcoal/80 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-white shrink-0">
          <h2 className="text-xl font-bold text-acutant-charcoal flex items-center gap-2 uppercase tracking-wide">
            <Server className="w-5 h-5 text-acutant-red" />
            System Configuration
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-acutant-charcoal transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <div className="overflow-y-auto p-8 space-y-10">
          {/* AI Section */}
          <section>
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">
              <Key className="w-4 h-4" />
              AI Service Configuration
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-acutant-charcoal mb-2 uppercase tracking-wide">
                  Google Gemini API Key
                </label>
                <input
                  type="password"
                  value={localApiKey}
                  onChange={(e) => setLocalApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-4 py-3 border border-gray-300 focus:ring-1 focus:ring-acutant-red focus:border-acutant-red outline-none transition-all text-acutant-charcoal bg-gray-50 rounded-none placeholder-gray-400"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Required for fetching GST rates when offline cache misses occur.
                </p>
              </div>
            </div>
          </section>

          {/* Database Section */}
          <section>
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">
              <Database className="w-4 h-4" />
              PostgreSQL Connection
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-1 md:col-span-2">
                <label className="block text-xs font-bold text-acutant-charcoal mb-2 uppercase tracking-wide">
                  Host Address
                </label>
                <input
                  type="text"
                  value={localDbConfig.host}
                  onChange={(e) => handleDbChange('host', e.target.value)}
                  placeholder="localhost"
                  className="w-full px-4 py-3 border border-gray-300 focus:ring-1 focus:ring-acutant-red focus:border-acutant-red outline-none transition-all text-acutant-charcoal bg-gray-50 rounded-none placeholder-gray-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-acutant-charcoal mb-2 uppercase tracking-wide">
                  Port
                </label>
                <input
                  type="text"
                  value={localDbConfig.port}
                  onChange={(e) => handleDbChange('port', e.target.value)}
                  placeholder="5432"
                  className="w-full px-4 py-3 border border-gray-300 focus:ring-1 focus:ring-acutant-red focus:border-acutant-red outline-none transition-all text-acutant-charcoal bg-gray-50 rounded-none placeholder-gray-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-acutant-charcoal mb-2 uppercase tracking-wide">
                  Database Name
                </label>
                <input
                  type="text"
                  value={localDbConfig.database}
                  onChange={(e) => handleDbChange('database', e.target.value)}
                  placeholder="gst_master"
                  className="w-full px-4 py-3 border border-gray-300 focus:ring-1 focus:ring-acutant-red focus:border-acutant-red outline-none transition-all text-acutant-charcoal bg-gray-50 rounded-none placeholder-gray-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-acutant-charcoal mb-2 uppercase tracking-wide">
                  User
                </label>
                <input
                  type="text"
                  value={localDbConfig.user}
                  onChange={(e) => handleDbChange('user', e.target.value)}
                  placeholder="postgres"
                  className="w-full px-4 py-3 border border-gray-300 focus:ring-1 focus:ring-acutant-red focus:border-acutant-red outline-none transition-all text-acutant-charcoal bg-gray-50 rounded-none placeholder-gray-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-acutant-charcoal mb-2 uppercase tracking-wide">
                  Password
                </label>
                <input
                  type="password"
                  value={localDbConfig.password}
                  onChange={(e) => handleDbChange('password', e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 border border-gray-300 focus:ring-1 focus:ring-acutant-red focus:border-acutant-red outline-none transition-all text-acutant-charcoal bg-gray-50 rounded-none placeholder-gray-400"
                />
              </div>
            </div>
             <p className="mt-4 text-xs text-gray-500">
                  Connection details are encrypted locally. The app will attempt to sync with this server when online.
            </p>
          </section>
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end shrink-0">
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-8 py-3 bg-acutant-red hover:bg-[#C0302A] text-white font-bold transition-colors uppercase tracking-wide text-sm rounded-none shadow-sm"
          >
            <Save className="w-4 h-4" />
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;