import { GSTRecord } from '../types';

const STORAGE_KEY = 'gst_database_records';
const API_BASE = 'http://localhost:4000';

export const getRecords = (): GSTRecord[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to parse local storage", e);
    return [];
  }
};

export const saveRecord = (record: GSTRecord): void => {
  const current = getRecords();
  const filtered = current.filter(r => r.term.toLowerCase() !== record.term.toLowerCase());
  const updated = [record, ...filtered];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  // Also persist to Postgres (fire-and-forget)
  fetch(`${API_BASE}/api/gst-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  }).catch((err) => {
    console.error('Failed to sync record to API', err);
  });
};


export const findRecord = (term: string): GSTRecord | undefined => {
  const records = getRecords();
  return records.find(r => r.term.toLowerCase() === term.toLowerCase());
};

export const clearRecords = (): void => {
  localStorage.removeItem(STORAGE_KEY);

  fetch(`${API_BASE}/api/gst-records`, {
    method: 'DELETE',
  }).catch((err) => {
    console.error('Failed to clear records on API', err);
  });
};
