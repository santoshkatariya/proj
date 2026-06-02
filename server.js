const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const { randomUUID } = require('crypto');

const app = express();
const PORT = process.env.PORT || 4000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

async function ensureDb() {
  try {
    await fs.access(DB_PATH);
  } catch (err) {
    const initial = {
      problems: [
        {
          id: randomUUID(),
          title: 'Optimize last-mile delivery routes for perishable goods',
          category: 'Logistics',
          summary: 'Reduce spoilage by 15% during peak summer transit cycles with route intelligence.',
          location: 'Mumbai, India',
          bountyTarget: 120000,
          currentBounty: 45000,
          status: 'open',
          proposer: 'Global Command Center',
          tags: ['logistics', 'supply chain', 'optimization'],
          postedAt: new Date().toISOString()
        }
      ],
      solutions: [
        {
          id: randomUUID(),
          problemId: null,
          solver: 'Asha Innovations',
          title: 'AI-driven route prediction network',
          summary: 'Hybrid vehicle routing with temperature-aware heuristics and live traffic feed integration.',
          submittedAt: new Date().toISOString(),
          score: 89,
          bountyAwarded: 0
        }
      ]
    };

    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
  }
}

async function readDb() {
  await ensureDb();
  const content = await fs.readFile(DB_PATH, 'utf8');
  return JSON.parse(content);
}

async function writeDb(data) {
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function buildStats(db) {
  const openProblems = db.problems.filter(problem => problem.status === 'open').length;
  const totalProblems = db.problems.length;
  const totalSolutions = db.solutions.length;
  const totalBounty = db.problems.reduce((sum, problem) => sum + (problem.currentBounty || 0), 0);
  const fundedBounty = db.solutions.reduce((sum, solution) => sum + (solution.bountyAwarded || 0), 0);

  return {
    openProblems,
    totalProblems,
    totalSolutions,
    totalBounty,
    fundedBounty,
    activeSolvers: Array.from(new Set(db.solutions.map(s => s.solver))).length
  };
}

function buildLeaderboard(db) {
  const solverMap = {};
  db.solutions.forEach(solution => {
    if (!solverMap[solution.solver]) {
      solverMap[solution.solver] = { solver: solution.solver, solutions: 0, totalBounty: 0, averageScore: 0, scoreSum: 0 };
    }
    solverMap[solution.solver].solutions += 1;
    solverMap[solution.solver].totalBounty += solution.bountyAwarded || 0;
    solverMap[solution.solver].scoreSum += solution.score || 0;
  });

  return Object.values(solverMap)
    .map(entry => ({
      solver: entry.solver,
      solutions: entry.solutions,
      totalBounty: entry.totalBounty,
      averageScore: entry.solutions ? Math.round(entry.scoreSum / entry.solutions) : 0
    }))
    .sort((a, b) => b.totalBounty - a.totalBounty || b.averageScore - a.averageScore)
    .slice(0, 10);
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/problems', async (req, res) => {
  const db = await readDb();
  res.json(db.problems);
});

app.get('/api/problems/:id', async (req, res) => {
  const db = await readDb();
  const problem = db.problems.find(item => item.id === req.params.id);
  if (!problem) {
    return res.status(404).json({ error: 'Problem not found' });
  }
  res.json(problem);
});

app.post('/api/problems', async (req, res) => {
  const { title, category, summary, location, bountyTarget, proposer, tags } = req.body;
  if (!title || !summary || !category) {
    return res.status(400).json({ error: 'title, summary, and category are required' });
  }

  const db = await readDb();
  const problem = {
    id: randomUUID(),
    title,
    category,
    summary,
    location: location || 'Remote',
    bountyTarget: Number(bountyTarget) || 0,
    currentBounty: 0,
    status: 'open',
    proposer: proposer || 'Anonymous',
    tags: Array.isArray(tags) ? tags : [],
    postedAt: new Date().toISOString()
  };

  db.problems.unshift(problem);
  await writeDb(db);
  res.status(201).json(problem);
});

app.get('/api/problems/:id/solutions', async (req, res) => {
  const db = await readDb();
  const solutions = db.solutions.filter(s => s.problemId === req.params.id);
  res.json(solutions);
});

app.post('/api/problems/:id/solutions', async (req, res) => {
  const { solver, title, summary, score, bountyAwarded } = req.body;
  if (!solver || !title || !summary) {
    return res.status(400).json({ error: 'solver, title, and summary are required' });
  }

  const db = await readDb();
  const problem = db.problems.find(item => item.id === req.params.id);
  if (!problem) {
    return res.status(404).json({ error: 'Problem not found' });
  }

  const solution = {
    id: randomUUID(),
    problemId: problem.id,
    solver,
    title,
    summary,
    submittedAt: new Date().toISOString(),
    score: Number(score) || 0,
    bountyAwarded: Number(bountyAwarded) || 0
  };

  db.solutions.unshift(solution);
  await writeDb(db);
  res.status(201).json(solution);
});

app.get('/api/leaderboard', async (req, res) => {
  const db = await readDb();
  res.json(buildLeaderboard(db));
});

app.get('/api/stats', async (req, res) => {
  const db = await readDb();
  res.json(buildStats(db));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 't.html'));
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Problem Marketplace backend running on http://localhost:${PORT}`);
});
