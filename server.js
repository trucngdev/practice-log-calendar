const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// ---------- Subjects ----------

// List all subjects
app.get('/api/subjects', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, created_at FROM subjects ORDER BY created_at ASC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch subjects' });
  }
});

// Create a subject
app.post('/api/subjects', async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO subjects (name) VALUES ($1) RETURNING id, name, created_at',
      [name.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create subject' });
  }
});

// Delete a subject (and its entries, via cascade)
app.delete('/api/subjects/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM subjects WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete subject' });
  }
});

// ---------- Entries ----------

// Get all entries for a subject, as { 'YYYY-MM-DD': hours }
app.get('/api/subjects/:id/entries', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT entry_date, hours FROM practice_entries WHERE subject_id = $1',
      [req.params.id]
    );
    const entries = {};
    result.rows.forEach((row) => {
      const key = row.entry_date.toISOString().slice(0, 10);
      entries[key] = parseFloat(row.hours);
    });
    res.json(entries);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch entries' });
  }
});

// Upsert (create or update) the hours logged on one date
app.put('/api/subjects/:id/entries/:date', async (req, res) => {
  const { hours } = req.body;
  const { id, date } = req.params;
  if (typeof hours !== 'number' || hours <= 0) {
    return res.status(400).json({ error: 'hours must be a positive number' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO practice_entries (subject_id, entry_date, hours)
       VALUES ($1, $2, $3)
       ON CONFLICT (subject_id, entry_date)
       DO UPDATE SET hours = $3, updated_at = now()
       RETURNING entry_date, hours`,
      [id, date, hours]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save entry' });
  }
});

// Delete the entry for one date
app.delete('/api/subjects/:id/entries/:date', async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM practice_entries WHERE subject_id = $1 AND entry_date = $2',
      [req.params.id, req.params.date]
    );
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete entry' });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Practice log API running on port ${PORT}`));
