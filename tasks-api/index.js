import express from 'express';
import helmet from 'helmet';
import pkg from 'pg';
const { Pool } = pkg;

const app = express();
app.use(helmet());
app.use(express.json());

const {
  PGHOST = 'postgres',
  PGUSER = 'taskuser',
  PGPASSWORD = 'taskpass',
  PGDATABASE = 'taskdb',
  PGPORT = 5432
} = process.env;

const pool = new Pool({ host: PGHOST, user: PGUSER, password: PGPASSWORD, database: PGDATABASE, port: Number(PGPORT) });

app.get('/healthz', (_req, res) => res.status(200).send('ok'));

// All routes are prefixed with /api/tasks to make Ingress easy
app.get('/api/tasks', async (_req, res) => {
  const { rows } = await pool.query('SELECT id, title, done FROM tasks ORDER BY id');
  res.json(rows);
});

app.post('/api/tasks', async (req, res) => {
  const { title } = req.body;
  if (!title || !title.trim()) return res.status(400).json({ error: 'title is required' });
  const { rows } = await pool.query('INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, done', [title.trim()]);
  res.status(201).json(rows[0]);
});

app.patch('/api/tasks/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { title, done } = req.body;
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid id' });
  const fields = [];
  const values = [];
  let i = 1;
  if (typeof title === 'string') { fields.push(`title = $${i++}`); values.push(title); }
  if (typeof done === 'boolean') { fields.push(`done = $${i++}`); values.push(done); }
  if (!fields.length) return res.status(400).json({ error: 'nothing to update' });
  values.push(id);
  const { rowCount, rows } = await pool.query(`UPDATE tasks SET ${fields.join(', ')} WHERE id = $${i} RETURNING id, title, done`, values);
  if (!rowCount) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});

app.delete('/api/tasks/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid id' });
  const { rowCount } = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
  if (!rowCount) return res.status(404).json({ error: 'not found' });
  res.status(204).send();
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`tasks-api listening on ${port}`));
