// API de l'application en ligne (fonction Vercel + base Neon).
// Même adresses et mêmes réponses que le backend Spring Boot, qui reste utilisé en local (XAMPP).
// Toutes les requêtes /api/... arrivent ici grâce à la réécriture de vercel.json.
import bcrypt from 'bcryptjs';
import { query, ensureReady } from './_lib/db.js';
import { createToken, verifyToken } from './_lib/auth.js';

const LEVELS = ['SATISFIED', 'PARTIALLY_SATISFIED', 'NOT_SATISFIED'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+$/;

class ApiError extends Error {
  constructor(status, code, field) {
    super(code);
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

const invalid = (field) => new ApiError(400, field === 'email' ? 'INVALID_EMAIL' : 'VALIDATION_ERROR', field);
const num = (v) => (v === null || v === undefined ? null : Number(v));
const isBlank = (v) => typeof v !== 'string' || v.trim() === '';

// ---------- Nombre de réponses par degré + taux (comme LevelCounts.java) ----------
function levelCounts(satisfied = 0, partiallySatisfied = 0, notSatisfied = 0) {
  const total = satisfied + partiallySatisfied + notSatisfied;
  const percent = (v) => (total === 0 ? 0 : Math.round((v * 1000) / total) / 10);
  return {
    satisfied, partiallySatisfied, notSatisfied, total,
    satisfactionRate: percent(satisfied),
    partialRate: percent(partiallySatisfied),
    dissatisfactionRate: percent(notSatisfied),
  };
}
const plus = (a, b) => levelCounts(a.satisfied + b.satisfied, a.partiallySatisfied + b.partiallySatisfied, a.notSatisfied + b.notSatisfied);

/** Lignes (clé, level, n) -> Map clé -> levelCounts */
function groupCounts(rows, key) {
  const raw = new Map();
  for (const r of rows) {
    const k = num(r[key]);
    const c = raw.get(k) || { SATISFIED: 0, PARTIALLY_SATISFIED: 0, NOT_SATISFIED: 0 };
    c[r.level] = Number(r.n);
    raw.set(k, c);
  }
  const out = new Map();
  for (const [k, c] of raw) out.set(k, levelCounts(c.SATISFIED, c.PARTIALLY_SATISFIED, c.NOT_SATISFIED));
  return out;
}

// ---------- Utilisateur connecté ----------
async function currentUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const username = verifyToken(header.slice(7));
  if (!username) return null;
  const rows = await query('SELECT id, username, full_name, role FROM app_users WHERE username = $1', [username]);
  return rows[0] || null;
}

async function requireRole(req, role) {
  const user = await currentUser(req);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED');
  if (user.role !== role) throw new ApiError(403, 'FORBIDDEN');
  return user;
}

const authResponse = (u) => ({ token: createToken(u), username: u.username, fullName: u.full_name, role: u.role });

// ---------- Questionnaire ----------
async function getCategories() {
  const rows = await query(
    `SELECT c.id, c.code, c.name_ar, c.name_fr, i.id AS item_id, i.name_ar AS item_ar, i.name_fr AS item_fr
     FROM categories c LEFT JOIN items i ON i.category_id = c.id
     ORDER BY c.display_order, c.id, i.display_order, i.id`);
  const list = [];
  const byId = new Map();
  for (const r of rows) {
    const id = num(r.id);
    let cat = byId.get(id);
    if (!cat) {
      cat = { id, code: r.code, nameAr: r.name_ar, nameFr: r.name_fr, items: [] };
      byId.set(id, cat);
      list.push(cat);
    }
    if (r.item_id !== null) cat.items.push({ id: num(r.item_id), nameAr: r.item_ar, nameFr: r.item_fr });
  }
  return list;
}

/** Vérifie le corps d'un envoi ; renvoie { itemIds, levels, comment } (une réponse par élément, la dernière l'emporte). */
async function readSurvey(body) {
  if (!Array.isArray(body.answers) || body.answers.length === 0) throw invalid('answers');
  const map = new Map();
  for (const a of body.answers) {
    const itemId = Number(a?.itemId);
    if (!Number.isInteger(itemId) || itemId <= 0) throw invalid('answers');
    if (!LEVELS.includes(a.level)) throw invalid('answers');
    map.set(itemId, a.level);
  }
  if (body.comment !== undefined && body.comment !== null && typeof body.comment !== 'string') throw invalid('comment');
  if (typeof body.comment === 'string' && body.comment.length > 2000) throw invalid('comment');

  const itemIds = [...map.keys()];
  const found = await query('SELECT count(*)::int AS n FROM items WHERE id = ANY($1::bigint[])', [itemIds]);
  if (Number(found[0].n) !== itemIds.length) throw new ApiError(400, 'UNKNOWN_ITEM');
  const comment = typeof body.comment === 'string' && body.comment.trim() !== '' ? body.comment.trim() : null;
  return { itemIds, levels: itemIds.map((id) => map.get(id)), comment };
}

const surveyDto = (submittedAt, s) => ({
  submittedAt,
  comment: s.comment,
  answers: s.itemIds.map((itemId, i) => ({ itemId, level: s.levels[i] })),
});

function browserId(req) {
  const id = String(req.headers['x-browser-id'] || '').trim();
  if (!UUID.test(id)) throw new ApiError(400, 'INVALID_BROWSER_ID');
  return id.toLowerCase();
}

async function submitAnonymous(req, body) {
  const s = await readSurvey(body);
  const id = browserId(req);
  const existing = await query('SELECT 1 FROM survey_responses WHERE browser_id = $1', [id]);
  if (existing.length) throw new ApiError(409, 'ALREADY_SUBMITTED');
  try {
    // réponse + éléments enregistrés en une seule requête (tout ou rien)
    const rows = await query(
      `WITH r AS (
         INSERT INTO survey_responses (browser_id, comment, submitted_at) VALUES ($1, $2, now())
         RETURNING id, submitted_at)
       INSERT INTO answers (response_id, item_id, level)
       SELECT r.id, x.item_id, x.level FROM r, unnest($3::bigint[], $4::text[]) AS x(item_id, level)
       RETURNING (SELECT submitted_at FROM r)`,
      [id, s.comment, s.itemIds, s.levels]);
    return surveyDto(rows[0].submitted_at, s);
  } catch (e) {
    // deux envois simultanés depuis le même navigateur : la contrainte unique tranche
    if (e.code === '23505') throw new ApiError(409, 'ALREADY_SUBMITTED');
    throw e;
  }
}

async function submitForUser(user, body) {
  const s = await readSurvey(body);
  // crée ou remplace la réponse du citoyen, en une seule requête
  const rows = await query(
    `WITH r AS (
       INSERT INTO survey_responses (user_id, comment, submitted_at) VALUES ($1, $2, now())
       ON CONFLICT (user_id) DO UPDATE SET comment = EXCLUDED.comment, submitted_at = EXCLUDED.submitted_at
       RETURNING id, submitted_at),
     d AS (DELETE FROM answers WHERE response_id IN (SELECT id FROM r))
     INSERT INTO answers (response_id, item_id, level)
     SELECT r.id, x.item_id, x.level FROM r, unnest($3::bigint[], $4::text[]) AS x(item_id, level)
     RETURNING (SELECT submitted_at FROM r)`,
    [user.id, s.comment, s.itemIds, s.levels]);
  return surveyDto(rows[0].submitted_at, s);
}

async function answersOf(responseId) {
  const rows = await query('SELECT item_id, level FROM answers WHERE response_id = $1 ORDER BY id', [responseId]);
  return rows.map((a) => ({ itemId: num(a.item_id), level: a.level }));
}

// ---------- Comptes ----------
async function register(body) {
  const email = body.email;
  if (isBlank(email) || !EMAIL.test(email.trim()) || email.length > 120) throw invalid('email');
  if (isBlank(body.password) || body.password.length < 6 || body.password.length > 100) throw invalid('password');
  if (isBlank(body.fullName) || body.fullName.length > 120) throw invalid('fullName');
  const username = email.trim().toLowerCase(); // l'email sert d'identifiant
  try {
    const rows = await query(
      `INSERT INTO app_users (username, password, full_name, role, created_at, last_login_at, login_count)
       VALUES ($1, $2, $3, 'USER', now(), now(), 1)
       ON CONFLICT (username) DO NOTHING
       RETURNING username, full_name, role`,
      [username, bcrypt.hashSync(body.password, 10), body.fullName.trim()]);
    if (!rows.length) throw new ApiError(409, 'EMAIL_TAKEN');
    return authResponse(rows[0]);
  } catch (e) {
    if (e.code === '23505') throw new ApiError(409, 'EMAIL_TAKEN');
    throw e;
  }
}

async function login(body) {
  if (isBlank(body.email)) throw invalid('email');
  if (isBlank(body.password)) throw invalid('password');
  const username = body.email.trim().toLowerCase();
  const rows = await query('SELECT id, username, password, full_name, role FROM app_users WHERE username = $1', [username]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(body.password, user.password))) throw new ApiError(401, 'BAD_CREDENTIALS');
  // date et nombre de connexions, visibles par l'admin
  await query('UPDATE app_users SET last_login_at = now(), login_count = login_count + 1 WHERE id = $1', [user.id]);
  return authResponse(user);
}

// ---------- Administration ----------
async function statistics() {
  const [categories, counts, totals] = await Promise.all([
    getCategories(),
    query('SELECT item_id, level, count(*)::int AS n FROM answers GROUP BY item_id, level'),
    query(`SELECT (SELECT count(*)::int FROM survey_responses) AS total,
                  (SELECT count(*)::int FROM survey_responses WHERE user_id IS NULL) AS anonymous,
                  (SELECT count(*)::int FROM app_users WHERE role = 'USER') AS accounts`),
  ]);
  const byItem = groupCounts(counts, 'item_id');
  let overall = levelCounts();
  const cats = categories.map((c) => {
    let catTotal = levelCounts();
    const items = c.items.map((i) => {
      const ic = byItem.get(i.id) || levelCounts();
      catTotal = plus(catTotal, ic);
      return { id: i.id, nameAr: i.nameAr, nameFr: i.nameFr, counts: ic };
    });
    overall = plus(overall, catTotal);
    return { id: c.id, code: c.code, nameAr: c.nameAr, nameFr: c.nameFr, counts: catTotal, items };
  });
  const t = totals[0];
  return {
    totalResponses: Number(t.total),
    anonymousResponses: Number(t.anonymous),
    registeredResponses: Number(t.total) - Number(t.anonymous),
    totalAccounts: Number(t.accounts),
    overall,
    categories: cats,
  };
}

async function responses(q) {
  const page = Math.max(parseInt(q.page, 10) || 0, 0);
  const size = Math.min(Math.max(parseInt(q.size, 10) || 20, 1), 100);
  const [rows, count] = await Promise.all([
    query(
      `SELECT r.id, r.user_id, r.comment, r.submitted_at, u.full_name, u.username
       FROM survey_responses r LEFT JOIN app_users u ON u.id = r.user_id
       ORDER BY r.submitted_at DESC, r.id DESC LIMIT $1 OFFSET $2`,
      [size, page * size]),
    query('SELECT count(*)::int AS n FROM survey_responses'),
  ]);
  const ids = rows.map((r) => num(r.id));
  const byResponse = ids.length
    ? groupCounts(await query(
      `SELECT response_id, level, count(*)::int AS n FROM answers
       WHERE response_id = ANY($1::bigint[]) GROUP BY response_id, level`, [ids]), 'response_id')
    : new Map();
  const total = Number(count[0].n);
  return {
    content: rows.map((r) => ({
      id: num(r.id),
      anonymous: r.user_id === null,
      fullName: r.user_id === null ? null : r.full_name,
      username: r.user_id === null ? null : r.username,
      submittedAt: r.submitted_at,
      comment: r.comment,
      counts: byResponse.get(num(r.id)) || levelCounts(),
    })),
    page,
    size,
    totalElements: total,
    totalPages: Math.ceil(total / size),
  };
}

async function responseDetail(idText) {
  const id = Number(idText);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(404, 'RESPONSE_NOT_FOUND');
  const rows = await query(
    `SELECT r.id, r.user_id, r.comment, r.submitted_at, u.full_name, u.username
     FROM survey_responses r LEFT JOIN app_users u ON u.id = r.user_id WHERE r.id = $1`, [id]);
  const r = rows[0];
  if (!r) throw new ApiError(404, 'RESPONSE_NOT_FOUND');
  return {
    id: num(r.id),
    anonymous: r.user_id === null,
    fullName: r.user_id === null ? null : r.full_name,
    username: r.user_id === null ? null : r.username,
    submittedAt: r.submitted_at,
    comment: r.comment,
    answers: await answersOf(r.id),
  };
}

async function accounts() {
  const rows = await query(
    `SELECT u.id, u.username, u.full_name, u.role, u.created_at, u.last_login_at, u.login_count,
            r.submitted_at AS responded_at
     FROM app_users u LEFT JOIN survey_responses r ON r.user_id = u.id
     ORDER BY u.last_login_at DESC NULLS LAST, u.created_at DESC`);
  return rows.map((u) => ({
    id: num(u.id),
    username: u.username,
    fullName: u.full_name,
    role: u.role,
    createdAt: u.created_at,
    lastLoginAt: u.last_login_at,
    loginCount: Number(u.login_count),
    respondedAt: u.responded_at,
  }));
}

// ---------- Aiguillage ----------
function routePath(req) {
  let p = req.query?.__path;
  if (Array.isArray(p)) p = p.join('/');
  if (typeof p !== 'string') p = String(req.url || '').split('?')[0].replace(/^\/api\/?/, '');
  return p.replace(/^\/+|\/+$/g, '');
}

function readBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { throw new ApiError(400, 'VALIDATION_ERROR'); }
  }
  return body && typeof body === 'object' ? body : {};
}

async function route(req, res) {
  const path = routePath(req);
  const m = req.method;
  const body = m === 'POST' ? readBody(req) : {};

  if (path === 'public/categories' && m === 'GET') return getCategories();
  if (path === 'public/survey' && m === 'POST') return submitAnonymous(req, body);
  if (path === 'public/survey/status' && m === 'GET') {
    const rows = await query('SELECT submitted_at FROM survey_responses WHERE browser_id = $1', [browserId(req)]);
    return { submitted: rows.length > 0, submittedAt: rows[0]?.submitted_at ?? null };
  }
  if (path === 'auth/register' && m === 'POST') return register(body);
  if (path === 'auth/login' && m === 'POST') return login(body);

  if (path === 'survey/me' && m === 'GET') {
    const user = await requireRole(req, 'USER');
    const rows = await query('SELECT id, comment, submitted_at FROM survey_responses WHERE user_id = $1', [user.id]);
    if (!rows.length) {
      res.status(204).end(); // pas encore répondu
      return undefined;
    }
    return { submittedAt: rows[0].submitted_at, comment: rows[0].comment, answers: await answersOf(rows[0].id) };
  }
  if (path === 'survey' && m === 'POST') return submitForUser(await requireRole(req, 'USER'), body);

  if (path.startsWith('admin/')) {
    await requireRole(req, 'ADMIN');
    if (path === 'admin/statistics' && m === 'GET') return statistics();
    if (path === 'admin/responses' && m === 'GET') return responses(req.query || {});
    const detail = path.match(/^admin\/responses\/([^/]+)$/);
    if (detail && m === 'GET') return responseDetail(detail[1]);
    if (path === 'admin/accounts' && m === 'GET') return accounts();
  }
  throw new ApiError(404, 'NOT_FOUND');
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    await ensureReady();
    const result = await route(req, res);
    if (result !== undefined) res.status(200).json(result);
  } catch (e) {
    if (e instanceof ApiError) {
      res.status(e.status).json(e.field ? { error: e.code, field: e.field } : { error: e.code });
    } else if (e.apiCode) {
      console.error(e.message);
      res.status(e.apiStatus || 500).json({ error: e.apiCode });
    } else {
      console.error(e);
      res.status(500).json({ error: 'SERVER_ERROR' });
    }
  }
}
