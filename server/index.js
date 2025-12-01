import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pkg from 'pg';

const { Pool } = pkg;

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD
});

function normalizeEffectiveDate(value) {
  if (!value || typeof value !== 'string') return null;
  let v = value.trim();

  const dot = v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (dot) {
    const [, d, m, y] = dot;
    return `${y}-${m}-${d}`;
  }

  const ord = v.match(/(\d{1,2})(st|nd|rd|th)\s+([A-Za-z]+)\s+(\d{4})/);
  if (ord) {
    const [, d, , month, y] = ord;
    v = `${d} ${month} ${y}`;
  } else {
    const m = v.match(/\b[A-Za-z]+\s+\d{1,2},?\s*\d{4}\b/);
    if (m) v = m[0];
  }

  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function normalizeTermCategories(value) {
  if (!value || typeof value !== 'string') return value;
  return value
    .split(/[;,>/]/)      // split on common separators , ; > /
    .map(part => part.trim())
    .filter(Boolean)
    .join('; ');          // join with semicolon + space
}

// Health check
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'DB not reachable' });
  }
});

// Get all records (basic list)
app.get('/api/gst-records', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM gst_records ORDER BY created_at DESC LIMIT 200`
    );
    res.json(rows);
  } catch (err) {
    console.error('GET /api/gst-records error', err);
    res.status(500).json({ message: 'Failed to fetch records' });
  }
});

// Create/save a record (matching GSTRecord + relatedPossibilities)
app.post('/api/gst-records', async (req, res) => {
  const {
    id,
    term,
    hsn,
    rate,
    description,
    reasoning,
    source,
    timestamp,
    certaintyScore,
    sourceCitation,
    effectiveDate,
    isAmbiguous,
    clarifyingQuestion,
    options,
    relatedPossibilities
  } = req.body || {};

  if (isAmbiguous) {
    return res.status(400).json({ message: 'Clarifications are stored separately' });
  }

  if (!term || !hsn || !rate || !description || !reasoning || !source) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  // Build term as semicolon-separated categories: search term; legal description
  const combinedTerm = `${term}; ${description}`;
  const normalizedTerm = normalizeTermCategories(combinedTerm);
  const normalizedRelated = Array.isArray(relatedPossibilities)
    ? relatedPossibilities
        .filter(rp => rp && rp.name)
        .map(rp => ({ ...rp, name: normalizeTermCategories(rp.name) }))
    : [];

  const normalizedEffectiveDate = normalizeEffectiveDate(effectiveDate);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const allTerms = [normalizedTerm, ...normalizedRelated.map(rp => rp.name)];
    if (allTerms.length > 0) {
      await client.query(
        `DELETE FROM gst_records
         WHERE LOWER(term) = ANY($1::text[])`,
        [allTerms.map(t => t.toLowerCase())]
      );
    }

    const insertRecord = `
      INSERT INTO gst_records (
        id, term, hsn, rate, description, reasoning, source,
        timestamp_ms, certainty_score, source_citation, effective_date,
        is_ambiguous, clarifying_question, options
      )
      VALUES (
        COALESCE($1::uuid, uuid_generate_v4()),
        $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11,
        $12, $13, $14
      )
      RETURNING id
    `;

    const { rows } = await client.query(insertRecord, [
      id || null,
      normalizedTerm,
      hsn,
      rate,
      description,
      reasoning,
      source,
      timestamp ?? Date.now(),
      certaintyScore ?? null,
      sourceCitation ?? null,
      normalizedEffectiveDate,
      false,
      null,
      null
    ]);
    const gstRecordId = rows[0].id;

    if (normalizedRelated.length > 0) {
      const insertVariant = `
        INSERT INTO gst_records (
          id, term, hsn, rate, description, reasoning, source,
          timestamp_ms, certainty_score, source_citation, effective_date,
          is_ambiguous, clarifying_question, options
        )
        VALUES (
          uuid_generate_v4(),
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10,
          false, null, null
        )
      `;

      for (const rp of normalizedRelated) {
        await client.query(insertVariant, [
          rp.name,
          rp.hsn,
          rp.rate,
          description,
          reasoning,
          source,
          timestamp ?? Date.now(),
          rp.certaintyScore ?? null,
          sourceCitation ?? null,
          normalizedEffectiveDate
        ]);
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ id: gstRecordId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('POST /api/gst-records error', err);
    res.status(500).json({ message: 'Failed to save record' });
  } finally {
    client.release();
  }
});

// Clear all records (similar to Clear DB in UI)
app.delete('/api/gst-records', async (req, res) => {
  try {
    await pool.query('TRUNCATE gst_related_possibilities, gst_records RESTART IDENTITY CASCADE');
    res.json({ message: 'All records cleared' });
  } catch (err) {
    console.error('DELETE /api/gst-records error', err);
    res.status(500).json({ message: 'Failed to clear records' });
  }
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`GST API listening on http://localhost:${port}`);
});

app.post('/api/gst-related', async (req, res) => {
  const { term, clarifyingQuestion, options } = req.body || {};

  if (!term) {
    return res.status(400).json({ message: 'term is required' });
  }

  try {
    // Optional: clear old clarifications for this term
    await pool.query(
      `DELETE FROM gst_related_possibilities
       WHERE gst_record_id IS NULL AND LOWER(term) = LOWER($1)`,
      [term]
    );

    await pool.query(
      `
      INSERT INTO gst_related_possibilities (term, clarifying_question, options)
      VALUES ($1, $2, $3)
      `,
      [term, clarifyingQuestion ?? null, options ?? null]
    );

    res.status(201).json({ message: 'intermediate stored' });
  } catch (err) {
    console.error('POST /api/gst-related error', err);
    res.status(500).json({ message: 'Failed to save intermediate step' });
  }
});


app.get('/api/gst-records/by-term', async (req, res) => {
  const { term } = req.query;
  if (!term || typeof term !== 'string') {
    return res.status(400).json({ message: 'term is required' });
  }

  try {
    // Normalize the search term the same way we store categories
    const searchTerm = normalizeTermCategories(term);

    // 1) If this term has a clarification entry, treat it as broad and avoid auto-resolving
    const clar = await pool.query(
      `SELECT 1
       FROM gst_related_possibilities
       WHERE gst_record_id IS NULL AND LOWER(term) = LOWER($1)
       LIMIT 1`,
      [searchTerm]
    );

    if (clar.rows.length > 0) {
      return res.status(404).json({ message: 'Clarification required for this term' });
    }

    // 2) Final records only; match if any semicolon-separated category equals the search term
    const { rows } = await pool.query(
      `SELECT * FROM gst_records
       WHERE EXISTS (
         SELECT 1
         FROM unnest(string_to_array(term, ';')) AS part
         WHERE LOWER(trim(part)) = LOWER($1)
       )
       ORDER BY created_at DESC
       LIMIT 1`,
      [searchTerm]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Not found' });
    }

    const record = rows[0];

    // Attach related GST products (variants) for this record
    const related = await pool.query(
      `SELECT name, hsn, rate, certainty_score
       FROM gst_related_possibilities
       WHERE gst_record_id = $1`,
      [record.id]
    );

    record.relatedPossibilities = related.rows;
    res.json(record);
  } catch (err) {
    console.error('GET /api/gst-records/by-term error', err);
    res.status(500).json({ message: 'Failed to fetch record' });
  }
});
