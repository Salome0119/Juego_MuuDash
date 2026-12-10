require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { Pool } = require('pg');

const PORT = Number(process.env.PORT || 4000);
const DATABASE_URL = process.env.DATABASE_URL;
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'dev-secret-change-me';
const MAX_LEVEL = 4;
const MAX_WEAPONS = 5;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30;

if (!DATABASE_URL) {
  console.error('Falta DATABASE_URL en server/.env');
  process.exit(1);
}

function buildPoolConfig(url) {
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('channel_binding');
    return {
      connectionString: parsed.toString(),
      ssl: { rejectUnauthorized: false },
    };
  } catch {
    return { connectionString: url, ssl: { rejectUnauthorized: false } };
  }
}

const pool = new Pool(buildPoolConfig(DATABASE_URL));

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function makeSalt() {
  return crypto.randomBytes(16).toString('hex');
}

function safeEqual(a, b) {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufferA, bufferB);
}

function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${signature}`;
}

function verifyToken(token) {
  if (typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [body, signature] = parts;
  const expected = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(body)
    .digest('base64url');
  if (!safeEqual(signature, expected)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function publicUser(row) {
  return {
    username: row.username,
    unlockedLevel: row.unlocked_level,
    coins: row.coins,
    weapons: row.owned_weapons,
    equippedWeapon: row.equipped_weapon,
  };
}

function sanitizeOwnedWeapons(input) {
  const base = Array.isArray(input) ? input : [];
  const valid = base.filter(
    (value) =>
      Number.isInteger(value) && value >= 0 && value < MAX_WEAPONS
  );
  return Array.from(new Set([0, ...valid])).sort((a, b) => a - b);
}

function validateCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') {
    return 'Datos inválidos';
  }
  const name = username.trim();
  if (name.length < 3 || name.length > 20) {
    return 'El usuario debe tener entre 3 y 20 caracteres';
  }
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    return 'El usuario solo puede tener letras, números y _';
  }
  if (password.length < 4 || password.length > 100) {
    return 'La contraseña debe tener al menos 4 caracteres';
  }
  return null;
}

const app = express();
app.use(cors());
app.use(express.json());

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    return res.status(401).json({ error: 'Sesión no válida' });
  }
  req.user = payload;
  next();
}

app.get('/health', (_req, res) => res.json({ ok: true }));

app.post('/auth/register', async (req, res) => {
  const { username, password } = req.body || {};
  const validationError = validateCredentials(username, password);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }
  const name = username.trim();
  const salt = makeSalt();
  const hash = hashPassword(password, salt);
  try {
    const result = await pool.query(
      `INSERT INTO users (username, password_hash, password_salt, unlocked_level)
       VALUES ($1, $2, $3, 1)
       RETURNING id, username, unlocked_level, coins, owned_weapons, equipped_weapon`,
      [name, hash, salt]
    );
    const row = result.rows[0];
    const token = signToken({ uid: row.id, exp: Date.now() + TOKEN_TTL_MS });
    return res.json({ token, user: publicUser(row) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Ese usuario ya existe. Inicia sesión.' });
    }
    console.error('register', error);
    return res.status(500).json({ error: 'Error del servidor' });
  }
});

app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Datos inválidos' });
  }
  try {
    const result = await pool.query(
      `SELECT id, username, password_hash, password_salt, unlocked_level,
              coins, owned_weapons, equipped_weapon
       FROM users WHERE username = $1`,
      [username.trim()]
    );
    const row = result.rows[0];
    if (!row) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }
    const hash = hashPassword(password, row.password_salt);
    if (!safeEqual(hash, row.password_hash)) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }
    const token = signToken({ uid: row.id, exp: Date.now() + TOKEN_TTL_MS });
    return res.json({ token, user: publicUser(row) });
  } catch (error) {
    console.error('login', error);
    return res.status(500).json({ error: 'Error del servidor' });
  }
});

app.get('/me', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, username, unlocked_level, coins, owned_weapons, equipped_weapon
       FROM users WHERE id = $1`,
      [req.user.uid]
    );
    const row = result.rows[0];
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    return res.json({ user: publicUser(row) });
  } catch (error) {
    console.error('me', error);
    return res.status(500).json({ error: 'Error del servidor' });
  }
});

app.post('/progress/unlock', auth, async (req, res) => {
  const level = Number(req.body && req.body.level);
  if (!Number.isInteger(level) || level < 1) {
    return res.status(400).json({ error: 'Nivel inválido' });
  }
  const target = Math.min(MAX_LEVEL, level);
  try {
    const result = await pool.query(
      `UPDATE users
       SET unlocked_level = GREATEST(unlocked_level, $2)
       WHERE id = $1
       RETURNING username, unlocked_level, coins, owned_weapons, equipped_weapon`,
      [req.user.uid, target]
    );
    const row = result.rows[0];
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    return res.json({ user: publicUser(row) });
  } catch (error) {
    console.error('unlock', error);
    return res.status(500).json({ error: 'Error del servidor' });
  }
});

app.post('/progress/save', auth, async (req, res) => {
  const body = req.body || {};
  const coins = Number(body.coins);
  const equippedWeapon = Number(body.equippedWeapon);
  if (!Number.isInteger(coins) || coins < 0) {
    return res.status(400).json({ error: 'Monedas inválidas' });
  }
  const safeCoins = Math.min(coins, 1000000);
  const ownedWeapons = sanitizeOwnedWeapons(body.ownedWeapons);
  const equipped =
    Number.isInteger(equippedWeapon) && ownedWeapons.includes(equippedWeapon)
      ? equippedWeapon
      : 0;
  try {
    const result = await pool.query(
      `UPDATE users
       SET coins = $2, owned_weapons = $3, equipped_weapon = $4
       WHERE id = $1
       RETURNING username, unlocked_level, coins, owned_weapons, equipped_weapon`,
      [req.user.uid, safeCoins, ownedWeapons, equipped]
    );
    const row = result.rows[0];
    if (!row) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }
    return res.json({ user: publicUser(row) });
  } catch (error) {
    console.error('save-progress', error);
    return res.status(500).json({ error: 'Error del servidor' });
  }
});

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      unlocked_level INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pool.query(
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS coins INTEGER NOT NULL DEFAULT 0'
  );
  await pool.query(
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS owned_weapons INTEGER[] NOT NULL DEFAULT '{0}'"
  );
  await pool.query(
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS equipped_weapon INTEGER NOT NULL DEFAULT 0'
  );
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`API MuuDash escuchando en http://0.0.0.0:${PORT}`);
  });
}

init().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error);
  process.exit(1);
});
