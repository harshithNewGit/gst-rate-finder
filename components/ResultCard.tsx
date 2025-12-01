import React, { useState } from 'react';
import { GSTRecord } from '../types';
import { Database, Sparkles, AlertCircle, HelpCircle, ArrowRight, ShieldCheck, FileText, Calendar } from 'lucide-react';

interface ResultCardProps {
  record: GSTRecord | null;
  status: 'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR';
  errorMsg: string | null;
  onRefine: (refinement: string) => void;
}

const ResultCard: React.FC<ResultCardProps> = ({ record, status, errorMsg, onRefine }) => {
  const [customRefinement, setCustomRefinement] = useState('');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customRefinement.trim()) {
      onRefine(customRefinement.trim());
      setCustomRefinement('');
    }
  };

  const getCertaintyColor = (score?: number) => {
    if (!score) return 'bg-gray-100 text-gray-600';
    if (score >= 80) return 'bg-green-50 text-green-700 border-green-200';
    if (score >= 50) return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    return 'bg-red-50 text-red-700 border-red-200';
  };

  if (status === 'LOADING') {
    return (
      <div className="w-full bg-white shadow-sm border border-gray-200 p-8 animate-pulse">
        <div className="h-6 bg-gray-100 w-1/3 mb-4"></div>
        <div className="h-10 bg-gray-100 w-1/2 mb-6"></div>
        <div className="space-y-3">
          <div className="h-4 bg-gray-100 w-full"></div>
          <div className="h-4 bg-gray-100 w-5/6"></div>
        </div>
      </div>
    );
  }

  if (status === 'ERROR') {
    return (
      <div className="w-full bg-red-50 border border-red-100 p-6 flex items-start gap-4">
        <AlertCircle className="w-6 h-6 text-acutant-red shrink-0" />
        <div>
          <h3 className="text-acutant-charcoal font-bold">Unable to fetch details</h3>
          <p className="text-red-700 text-sm mt-1">{errorMsg || "An unknown error occurred."}</p>
        </div>
      </div>
    );
  }

  if (!record || status === 'IDLE') return null;

  const isAI = record.source === 'AI_GENERATED';
  const isAmbiguous = record.isAmbiguous;

  // --- AMBIGUOUS VIEW ---
  if (isAmbiguous) {
    return (
      <div className="w-full bg-white shadow-lg border-t-4 border-t-acutant-red border-x border-b border-gray-200 overflow-hidden transition-all duration-500 animate-in fade-in slide-in-from-bottom-4">
        <div className="px-6 py-3 bg-gray-50 text-acutant-charcoal text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b border-gray-100">
          <HelpCircle className="w-4 h-4 text-acutant-red" />
          Clarification Needed
        </div>
        
        <div className="p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold text-acutant-charcoal mb-2">
            {record.clarifyingQuestion || "This search term is broad."}
          </h2>
          <p className="text-gray-600 mb-6">
            We found multiple potential matches for <span className="font-semibold text-acutant-charcoal">"{record.term}"</span>. Please select a specific type to get the exact GST rate.
          </p>

          <div className="flex flex-wrap gap-2 mb-6">
            {record.options?.map((option, idx) => (
              <button
                key={idx}
                onClick={() => onRefine(option)}
                className="px-5 py-2 bg-white hover:bg-acutant-red hover:text-white border border-gray-300 text-acutant-charcoal font-medium transition-colors shadow-sm"
              >
                {option}
              </button>
            ))}
          </div>

          <form onSubmit={handleCustomSubmit} className="flex gap-2 max-w-md">
            <input 
              type="text"
              placeholder="Or type specifics here..."
              className="flex-1 px-4 py-2 border border-gray-300 focus:outline-none focus:ring-1 focus:ring-acutant-red bg-white rounded-none"
              value={customRefinement}
              onChange={(e) => setCustomRefinement(e.target.value)}
            />
            <button 
              type="submit"
              className="px-4 py-2 bg-acutant-charcoal hover:bg-black text-white transition-colors rounded-none"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- SPECIFIC RESULT VIEW ---
  return (
    <div className="w-full bg-white shadow-xl border-t-4 border-t-acutant-red border-x border-b border-gray-200 overflow-hidden transition-all duration-500 animate-in fade-in slide-in-from-bottom-4">
      <div className="px-6 py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-between bg-gray-50 text-gray-500 border-b border-gray-100">
        <div className="flex items-center gap-2">
          {isAI ? <Sparkles className="w-4 h-4 text-acutant-red" /> : <Database className="w-4 h-4 text-acutant-charcoal" />}
          {isAI ? 'Researched by AI Agent' : 'Retrieved from Local Database'}
        </div>
        <span className="text-[10px] opacity-70">REF: {record.id.slice(0,8).toUpperCase()}</span>
      </div>

      <div className="p-6 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-baseline gap-4">
              <h2 className="text-5xl font-bold text-acutant-charcoal">{record.rate} <span className="text-2xl font-normal text-gray-400">GST</span></h2>
              <div className="px-3 py-1 bg-acutant-charcoal text-white text-sm font-mono tracking-wide">
                HSN {record.hsn}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold border ${getCertaintyColor(record.certaintyScore)}`}>
                <ShieldCheck className="w-3.5 h-3.5" />
                Certainty: {record.certaintyScore}%
              </span>
              {record.effectiveDate && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-gray-50 text-gray-600 border border-gray-200">
                  <Calendar className="w-3.5 h-3.5" />
                  Effective: {record.effectiveDate}
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
             <span className="inline-block px-3 py-1 bg-white text-gray-500 text-sm font-medium border border-gray-200 uppercase tracking-wide">
               Query: {record.term}
             </span>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-8">
          <div className="p-6 bg-[#FDFBFB] border-l-2 border-acutant-red">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Legal Description</h4>
            <p className="text-acutant-charcoal font-medium leading-relaxed">{record.description}</p>
          </div>

          <div className="p-6 bg-[#FDFBFB] border-l-2 border-gray-300">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Tax Reasoning</h4>
            <p className="text-gray-600 text-sm leading-relaxed">{record.reasoning}</p>
            {record.sourceCitation && (
              <div className="mt-4 pt-3 border-t border-gray-200 flex items-start gap-2 text-xs text-acutant-red font-semibold">
                <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                {record.sourceUrl ? (
                  <a
                    href={record.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-[#8b1c18]"
                  >
                    Source: {record.sourceCitation}
                  </a>
                ) : (
                  <span>Source: {record.sourceCitation}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RELATED POSSIBILITIES SECTION */}
        {record.relatedPossibilities && record.relatedPossibilities.length > 0 && (
          <div className="mt-8 pt-8 border-t border-gray-100">
            <h4 className="text-sm font-bold text-acutant-charcoal mb-4 flex items-center gap-2 uppercase tracking-wide">
              <div className="h-1 w-1 bg-acutant-red rounded-full"></div>
              Related Classifications
            </h4>
            <div className="overflow-hidden border border-gray-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-bold tracking-wider">
                  <tr>
                    <th className="px-4 py-3 border-b border-gray-200">Variant / Context</th>
                    <th className="px-4 py-3 border-b border-gray-200">HSN</th>
                    <th className="px-4 py-3 border-b border-gray-200">Rate</th>
                    <th className="px-4 py-3 border-b border-gray-200">Certainty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {record.relatedPossibilities.map((pos, idx) => (
                    <tr key={idx} className="bg-white hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-acutant-charcoal">{pos.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{pos.hsn}</td>
                      <td className="px-4 py-3 text-acutant-charcoal">{pos.rate}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-12 bg-gray-100 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${pos.certaintyScore > 75 ? 'bg-green-600' : 'bg-yellow-500'}`}
                              style={{ width: `${pos.certaintyScore}%` }}
                            ></div>
                          </div>
                          <span className="text-xs text-gray-400 font-mono">{pos.certaintyScore}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultCard;
