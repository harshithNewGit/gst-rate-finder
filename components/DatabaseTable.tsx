import React from 'react';
import { GSTRecord } from '../types';
import { Database, Trash2, HelpCircle, CheckCircle } from 'lucide-react';

interface DatabaseTableProps {
  records: GSTRecord[];
  onClear: () => void;
}

const DatabaseTable: React.FC<DatabaseTableProps> = ({ records, onClear }) => {
  if (records.length === 0) {
    return (
      <div className="text-center py-16 px-4 border border-dashed border-gray-300 bg-gray-50">
        <Database className="w-10 h-10 text-gray-300 mx-auto mb-4" />
        <p className="text-acutant-charcoal font-semibold">Database is empty</p>
        <p className="text-gray-500 text-sm mt-1">Start searching to build your local GST registry.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
        <h3 className="font-bold text-acutant-charcoal flex items-center gap-2 uppercase tracking-wide text-xs">
          <Database className="w-4 h-4 text-acutant-red" />
          Current Database Records
          <span className="bg-acutant-charcoal text-white px-2 py-0.5 text-[10px] rounded-none">
            {records.length}
          </span>
        </h3>
        <button
          onClick={onClear}
          className="text-gray-400 hover:text-acutant-red text-xs font-medium flex items-center gap-1 transition-colors uppercase tracking-wide"
        >
          <Trash2 className="w-3 h-3" />
          Clear DB
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-600">
          <thead className="bg-white text-xs uppercase font-bold text-gray-400 border-b border-gray-100">
            <tr>
              <th className="px-6 py-4 font-bold tracking-wider">Product Term</th>
              <th className="px-6 py-4 font-bold tracking-wider">HSN Code</th>
              <th className="px-6 py-4 font-bold tracking-wider">Rate</th>
              <th className="px-6 py-4 font-bold tracking-wider">Confidence</th>
              <th className="px-6 py-4 font-bold tracking-wider">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {records.map((record) => (
              <tr key={record.id} className="hover:bg-gray-50 transition-colors group">
                <td className="px-6 py-4 font-medium text-acutant-charcoal flex items-center gap-3">
                  {record.isAmbiguous 
                    ? <HelpCircle className="w-4 h-4 text-yellow-500" title="Ambiguous / Broad Term" />
                    : <CheckCircle className="w-4 h-4 text-green-500" title="Specific Match" />
                  }
                  <span className="truncate max-w-[200px]">{record.term}</span>
                </td>
                <td className="px-6 py-4 font-mono text-xs text-gray-500">{record.hsn}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2 py-1 text-xs font-bold ${
                    record.isAmbiguous 
                    ? 'text-yellow-600 bg-yellow-50' 
                    : 'text-acutant-charcoal bg-gray-100'
                  }`}>
                    {record.rate}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {record.certaintyScore ? (
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-1 bg-gray-100 overflow-hidden">
                        <div 
                          className={`h-full ${record.certaintyScore >= 80 ? 'bg-green-500' : record.certaintyScore >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${record.certaintyScore}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-gray-400">{record.certaintyScore}%</span>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-300">-</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span className={`text-[10px] uppercase tracking-wider font-bold ${
                    record.source === 'DATABASE'
                      ? 'text-gray-400' 
                      : 'text-acutant-red'
                  }`}>
                    {record.source === 'DATABASE' ? 'Cache' : 'AI Agent'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DatabaseTable;