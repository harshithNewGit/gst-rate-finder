import { GSTRecord, RelatedPossibility } from '../types';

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

// Map a row from /api/gst-records/by-term to GSTRecord
const mapDbRowToRecord = (row: any): GSTRecord => {
  const related: RelatedPossibility[] | undefined = row.relatedPossibilities
    ? row.relatedPossibilities.map((rp: any) => ({
        name: rp.name,
        hsn: rp.hsn,
        rate: rp.rate,
        certaintyScore: rp.certainty_score,
      }))
    : undefined;

  return {
    id: row.id,
    term: row.term,
    hsn: row.hsn,
    rate: row.rate,
    description: row.description,
    reasoning: row.reasoning,
    source: row.source, // 'DATABASE' | 'AI_GENERATED'
    timestamp: row.timestamp_ms,
    certaintyScore: row.certainty_score ?? undefined,
    sourceCitation: row.source_citation ?? undefined,
    effectiveDate: row.effective_date ?? undefined,
    isAmbiguous: row.is_ambiguous,
    clarifyingQuestion: row.clarifying_question ?? undefined,
    options: row.options ?? undefined,
    relatedPossibilities: related,
  };
};

// DB-first lookup: gst_records → gst_related_possibilities → localStorage
export const fetchRecord = async (term: string): Promise<GSTRecord | undefined> => {
  const trimmed = term.trim();
  if (!trimmed) return undefined;

  try {
    const res = await fetch(
      `${API_BASE}/api/gst-records/by-term?term=${encodeURIComponent(trimmed)}`
    );
    if (res.ok) {
      const row = await res.json();
      return mapDbRowToRecord(row);
    }
    if (res.status !== 404) {
      console.error('Error from /api/gst-records/by-term', await res.text());
    }
  } catch (e) {
    console.error('Failed to reach /api/gst-records/by-term', e);
  }

  // Fallback to localStorage cache
  return findRecord(trimmed);
};



export const saveRecord = (record: GSTRecord): void => {
  const current = getRecords();
  const filtered = current.filter(r => r.term.toLowerCase() !== record.term.toLowerCase());
  const updated = [record, ...filtered];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  // INTERMEDIATE STEP → gst_related_possibilities
  if (record.isAmbiguous) {
    fetch(`${API_BASE}/api/gst-related`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        term: record.term,
        clarifyingQuestion: record.clarifyingQuestion,
        options: record.options,
      }),
    }).catch(err => console.error('Failed to sync intermediate to API', err));
    return;
  }

  // FINAL ANSWER → gst_records
  fetch(`${API_BASE}/api/gst-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record),
  }).catch(err => console.error('Failed to sync record to API', err));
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
