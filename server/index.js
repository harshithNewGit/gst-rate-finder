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

// Get latest record by term (case-insensitive)
app.get('/api/gst-records/by-term', async (req, res) => {
  const { term } = req.query;
  if (!term || typeof term !== 'string') {
    return res.status(400).json({ message: 'term is required' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT * FROM gst_records
       WHERE LOWER(term) = LOWER($1)
       ORDER BY created_at DESC
       LIMIT 1`,
      [term]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Not found' });
    }

    const record = rows[0];

    // Load related possibilities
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

  if (!term || !hsn || !rate || !description || !reasoning || !source) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  // Normalize optional fields
  const normalizedEffectiveDate =
    effectiveDate && effectiveDate.trim() !== '' ? effectiveDate : null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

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
      term,
      hsn,
      rate,
      description,
      reasoning,
      source,
      timestamp ?? Date.now(),
      certaintyScore ?? null,
      sourceCitation ?? null,
      normalizedEffectiveDate,      // ← use this
      isAmbiguous ?? false,
      clarifyingQuestion ?? null,
      options ?? null
    ]);
    const gstRecordId = rows[0].id;

    if (Array.isArray(relatedPossibilities) && relatedPossibilities.length > 0) {
      const insertRel = `
        INSERT INTO gst_related_possibilities (
          gst_record_id, name, hsn, rate, certainty_score
        ) VALUES ($1, $2, $3, $4, $5)
      `;
      for (const rp of relatedPossibilities) {
        await client.query(insertRel, [
          gstRecordId,
          rp.name,
          rp.hsn,
          rp.rate,
          rp.certaintyScore ?? null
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
