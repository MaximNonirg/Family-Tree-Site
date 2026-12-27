import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pg from 'pg';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { error } from 'console';

const { Pool } = pg;

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

/* =================================
   Вспомогательное: ошибки и валидация
================================= */

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const asyncHandler = fn => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Переводит ошибки Postgres в понятные ответы
function handleDbError(err, res) {
    console.error('[DB ERROR]', {
        code: err.code,
        message: err.message,
        detail: err.detail,
        constraint: err.constraint
    });

    if (err.code === '23503') return res.status(400).json({ error: 'Связанная запись не найдена' });
    if (err.code === '23505') return res.status(409).json({ error: 'Такая запись уже существует' });
    if (err.code === '23514') return res.status(400).json({ error: 'Нарушено ограничение данных' });
    if (err.code === '22P02') return res.status(400).json({ error: 'Некорректный формат данных' });
    if (err.code === '22007') return res.status(400).json({ error: 'Некорректный формат даты' });
    if (err.code === 'P0001') return res.status(400).json({ error: err.message }); // RAISE EXCEPTION из триггера
    return res.status(500).json({ error: 'Ошибка сервера' });
}

function parseId(value, fieldName = 'id') {
    const n = Number(value);
    if (!Number.isInteger(n) || n <= 0) {
        throw new HttpError(400, `Некорректный ${fieldName}`);
    }
    return n;
}

const clean = v => (v === undefined || v === '' ? null : v);

const GENDERS = ['M', 'F', 'U'];
const PARENT_ROLES = ['father', 'mother', 'unknown'];
const RELATIONS = ['biological', 'adoptive', 'foster', 'step'];
const MARRIAGE_STATUSES = ['married', 'divorced', 'widowed', 'partners'];

function assertOneOf(value, allowed, fieldName) {
    if (!allowed.includes(value)) {
        throw new HttpError(400, `${fieldName} должен быть одним из: ${allowed.join(', ')}`);
    }
}

const app = express();
app.use(cors());
app.use(express.json());

/* =================================
   Люди
================================= */

/* ---------- Древо ---------- */
app.get('/api/family-chart', asyncHandler(async (req, res) => {
    const [persons, links, marriages] = await Promise.all([
        pool.query(
            `SELECT id, first_name, last_name, gender,
                    to_char(birth_date, 'DD.MM.YYYY') AS birthday
             FROM persons
             ORDER BY id`
        ),
        pool.query('SELECT parent_id, child_id FROM parent_child'),
        pool.query('SELECT person1_id, person2_id FROM marriages')
    ]);

    const people = new Map();
    for (const p of persons.rows) {
        const id = String(p.id);
        people.set(id, {
            id,
            data: {
                gender: p.gender === 'F' ? 'F' : 'M',
                realGender: p.gender,
                'first name': p.first_name || '',
                'last name': p.last_name || '',
                birthday: p.birthday || ''
            },
            rels: { parents: [], spouses: [], children: [] }
        });
    }

    for (const { parent_id, child_id } of links.rows) {
        const parent = people.get(String(parent_id));
        const child = people.get(String(child_id));
        if (!parent || !child) continue;
        parent.rels.children.push(child_id);
        child.rels.parents.push(parent_id);
    }

    for (const { person1_id, person2_id } of marriages.rows) {
        const a = people.get(String(person1_id));
        const b = people.get(String(person2_id));
        if (!a || !b) continue;
        a.rels.spouses.push(b.id);
        b.rels.spouses.push(a.id);
    }

    res.json([...people.values()]);
}));

// Какие поля человека можно менять: ключ из запроса -> колонка в БД
const PERSON_FIELDS = {
    firstName: 'first_name',
    middleName: 'middle_name',
    lastName: 'last_name',
    maidenName: 'maiden_name',
    gender: 'gender',
    birthDate: 'birth_date',
    birthPlace: 'birth_place',
    biography: 'biography'
};

/* ---------- Список людей ---------- */
app.get('/api/persons', asyncHandler(async (req, res) => {
    const result = await pool.query('SELECT * FROM persons ORDER BY id');
    res.json(result.rows);
}));

/* ---------- Биография отдельного человека ---------- */
app.get('/api/persons/:id/biography', asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await pool.query(
        'SELECT id, biography FROM persons WHERE id = $1',
        [id]
    );
    if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Человек не найден'});
    }

    res.json(result.rows[0]);
}));

/* ---------- Обновление биографии ---------- */
app.put('/api/persons/:id/biography', asyncHandler(async (req, res) => {
    const id  = parseId(req.params.id);
    const { biography } = req.body;
    const cleanBio = typeof biography === 'string' && biography.trim() !== ''
        ? biography.trim()
        : null;

    const result = await pool.query(
        'UPDATE persons SET biography = $1, updated_at = NOW() WHERE id = $2 RETURNING id, biography',
        [cleanBio, id]
    );
    if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Человек не найден' });
    }

    res.json(result.rows[0]);
}));

/* ---------- Список воспоминаний по id ---------- */
app.get('/api/person_memories/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const result = await pool.query('SELECT * FROM person_memories WHERE person_id = $1', [id]);
    res.json(result.rows);
}));

/* ---------- Добавление воспоминания ---------- */
app.post('/api/person_memories', asyncHandler(async (req, res) => {
    const { personId, memoryText, authorName, memoryDate } = req.body;
    const result = await pool.query(
        `INSERT INTO person_memories (person_id, memory_text, author_name, memory_date)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [personId, memoryText, authorName, memoryDate]
    );
    res.status(201).json(result.rows[0]);
}));

/* ---------- Редактирование воспоминания ---------- */
app.put('/api/person_memories/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const { memoryText, authorName, memoryDate } = req.body;

    if (typeof memoryText !== 'string' || memoryText.trim() === '') {
        throw new HttpError(400, 'Текст воспоминания обязателен');
    }

    const result = await pool.query(
        `UPDATE person_memories
         SET memory_text = $1,
             author_name = $2,
             memory_date = $3,
             updated_at = now()
         WHERE id = $4
         RETURNING *`,
        [memoryText.trim(), clean(authorName), clean(memoryDate), id]
    );

    if (result.rowCount === 0) throw new HttpError(404, 'Воспоминание не найдено');
    res.status(200).json(result.rows[0]);
}));

/* ---------- Удаление воспоминания ---------- */
app.delete('/api/person_memories/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const result = await pool.query('DELETE FROM person_memories WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) throw new HttpError(404, 'Воспоминание не найдено');
    res.status(204).send();
}));

/* ---------- Поиск человека по id ---------- */
app.get('/api/persons/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const result = await pool.query('SELECT * FROM persons WHERE id = $1', [id]);
    if (result.rowCount === 0) throw new HttpError(404, 'Человек не найден');
    res.json(result.rows[0]);
}));

/* ---------- Добавление человека ---------- */
app.post('/api/persons', asyncHandler(async (req, res) => {
    const { firstName, middleName, lastName, maidenName, gender, birthDate, birthPlace, biography } = req.body;

    if (!firstName) throw new HttpError(400, 'Имя обязательно');

    const finalGender = gender || 'U';
    assertOneOf(finalGender, GENDERS, 'gender');

    const result = await pool.query(
        `INSERT INTO persons (first_name, middle_name, last_name, maiden_name, gender, birth_date, birth_place, biography)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [firstName, clean(middleName), clean(lastName), clean(maidenName),
         finalGender, clean(birthDate), clean(birthPlace), clean(biography)]
    );
    res.status(201).json(result.rows[0]);
}));

/* ---------- Обновление человека ---------- */
app.put('/api/persons/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);

    const sets = [];
    const values = [];

    for (const [key, column] of Object.entries(PERSON_FIELDS)) {
        if (!(key in req.body)) continue;

        const value = clean(req.body[key]);

        if (key === 'gender') assertOneOf(value, GENDERS, 'gender');
        if (key === 'firstName' && !value) throw new HttpError(400, 'Имя не может быть пустым');

        values.push(value);
        sets.push(`${column} = $${values.length}`);
    }

    if (sets.length === 0) throw new HttpError(400, 'Нет полей для обновления');

    values.push(id);
    const result = await pool.query(
        `UPDATE persons SET ${sets.join(', ')}, updated_at = now()
         WHERE id = $${values.length}
         RETURNING *`,
        values
    );

    if (result.rowCount === 0) throw new HttpError(404, 'Человек не найден');
    res.json(result.rows[0]);
}));

/* ---------- Удаление человека ---------- */
app.delete('/api/persons/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const result = await pool.query('DELETE FROM persons WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) throw new HttpError(404, 'Человек не найден');
    res.status(204).send();
}));

/* =================================
   Отношения
================================= */

/* ---------- Список отношений (родители, дети, супруги, сиблинги) ---------- */
app.get('/api/persons/:id/relatives', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const [parents, children, spouses, siblings] = await Promise.all([
        pool.query(
            `SELECT p.id, p.first_name, p.last_name, pc.parent_role, pc.relation
             FROM parent_child pc
             JOIN persons p ON p.id = pc.parent_id
             WHERE pc.child_id = $1`,
            [id]
        ),
        pool.query(
            `SELECT p.id, p.first_name, p.last_name, pc.parent_role, pc.relation
             FROM parent_child pc
             JOIN persons p ON p.id = pc.child_id
             WHERE pc.parent_id = $1`,
            [id]
        ),
        pool.query(
            `SELECT p.id, p.first_name, p.last_name,
                    m.id AS marriage_id, m.status, m.start_date, m.end_date
             FROM marriages m
             JOIN persons p ON p.id = CASE WHEN m.person1_id = $1 THEN m.person2_id ELSE m.person1_id END
             WHERE m.person1_id = $1 OR m.person2_id = $1`,
            [id]
        ),
        pool.query(
            `SELECT DISTINCT p.id, p.first_name, p.last_name, p.gender
             FROM parent_child pc1
             JOIN parent_child pc2 ON pc1.parent_id = pc2.parent_id
             JOIN persons p ON p.id = pc2.child_id
             WHERE pc1.child_id = $1 AND pc2.child_id <> $1`,
            [id]
        )
    ]);

    res.json({
        parents: parents.rows,
        children: children.rows,
        spouses: spouses.rows,
        siblings: siblings.rows
    });
}));

/* ---------- Добавление связи родитель-ребёнок ---------- */
app.post('/api/parent-child', asyncHandler(async (req, res) => {
    const { parentRole, relation } = req.body;

    if (!req.body.parentId || !req.body.childId || !parentRole) {
        throw new HttpError(400, 'parentId, childId и parentRole обязательны');
    }

    const parentId = parseId(req.body.parentId, 'parentId');
    const childId = parseId(req.body.childId, 'childId');

    if (parentId === childId) {
        throw new HttpError(400, 'Человек не может быть родителем сам себе');
    }

    const finalRelation = relation || 'biological';
    assertOneOf(parentRole, PARENT_ROLES, 'parentRole');
    assertOneOf(finalRelation, RELATIONS, 'relation');

    const result = await pool.query(
        `INSERT INTO parent_child (parent_id, child_id, parent_role, relation)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [parentId, childId, parentRole, finalRelation]
    );
    res.status(201).json(result.rows[0]);
}));

/* ---------- Дерево по линии отца ---------- */
app.get('/api/tree/:rootId', asyncHandler(async (req, res) => {
    const rootId = String(parseId(req.params.rootId, 'rootId'));

    const [persons, links, marriages] = await Promise.all([
        pool.query('SELECT * FROM persons'),
        pool.query('SELECT parent_id, child_id FROM parent_child'),
        pool.query('SELECT person1_id, person2_id FROM marriages')
    ]);

    const byId = new Map(persons.rows.map(p => [String(p.id), p]));

    const add = (map, key, val) => {
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(val);
    };

    const childrenOf = new Map();
    for (const { parent_id, child_id } of links.rows) {
        add(childrenOf, String(parent_id), String(child_id));
    }

    const spousesOf = new Map();
    for (const m of marriages.rows) {
        const a = String(m.person1_id), b = String(m.person2_id);
        add(spousesOf, a, b);
        add(spousesOf, b, a);
    }

    const toDto = p => ({
        id: p.id,
        name: p.first_name,
        surname: p.last_name,
        dateOfBirth: p.birth_date,
        gender: p.gender
    });

    const visited = new Set();

    function buildNode(id) {
        const person = byId.get(id);
        if (!person || visited.has(id)) return null;
        visited.add(id);

        const spouseIds = (spousesOf.get(id) || []).filter(s => !visited.has(s));
        spouseIds.forEach(s => visited.add(s));

        // дети человека + дети его супругов, без дублей
        const childIds = new Set(
            [id, ...spouseIds].flatMap(x => childrenOf.get(x) || [])
        );

        return {
            ...toDto(person),
            spouses: spouseIds.map(s => toDto(byId.get(s))),
            children: [...childIds].map(buildNode).filter(Boolean)
        };
    }

    const tree = buildNode(rootId);
    if (!tree) throw new HttpError(404, 'Человек с таким id не найден');
    res.json(tree);
}));

/* ---------- Древо ---------- */
app.get('/api/full-tree', asyncHandler(async (req, res) => {
    const [persons, parentChild, marriages] = await Promise.all([
        pool.query('SELECT * FROM persons ORDER BY id'),
        pool.query('SELECT * FROM parent_child'),
        pool.query('SELECT * FROM marriages')
    ]);
    res.json({
        persons: persons.rows,
        parentChild: parentChild.rows,
        marriages: marriages.rows
    });
}));

/* =================================
   Браки
================================= */

/* ---------- Список браков ---------- */
app.get('/api/marriages', asyncHandler(async (req, res) => {
    const result = await pool.query('SELECT * FROM marriages ORDER BY id');
    res.json(result.rows);
}));

/* ---------- Создание брака ---------- */
app.post('/api/marriages', asyncHandler(async (req, res) => {
    const { status, startDate, endDate } = req.body;

    if (!req.body.person1Id || !req.body.person2Id) {
        throw new HttpError(400, 'person1Id и person2Id обязательны');
    }

    let person1Id = parseId(req.body.person1Id, 'person1Id');
    let person2Id = parseId(req.body.person2Id, 'person2Id');

    if (person1Id === person2Id) {
        throw new HttpError(400, 'Нельзя женить человека на самом себе');
    }
    if (person1Id > person2Id) {
        [person1Id, person2Id] = [person2Id, person1Id];
    }

    const finalStatus = status || 'married';
    assertOneOf(finalStatus, MARRIAGE_STATUSES, 'status');

    const result = await pool.query(
        `INSERT INTO marriages (person1_id, person2_id, status, start_date, end_date)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [person1Id, person2Id, finalStatus, clean(startDate), clean(endDate)]
    );
    res.status(201).json(result.rows[0]);
}));

/* ---------- Удаление брака ---------- */
app.delete('/api/marriages/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const result = await pool.query('DELETE FROM marriages WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) throw new HttpError(404, 'Брак не найден');
    res.status(204).send();
}));

/* =================================
   Медиа (Multer)
================================= */
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024}
});

/* ---------- Получение медиа ---------- */
app.get('/api/persons/:id/media', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const type = req.query.type;

    let query = 'SELECT * FROM media WHERE person_id = $1';
    const params = [id];
    
    if (type) {
        assertOneOf(type, ['photo', 'audio', 'video'], 'type');
        query += ' AND type_media = $2';
        params.push(type);
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
}));

/* ---------- Загрузка медиа ---------- */
app.post('/api/media', upload.single('file'), asyncHandler(async(req, res) => {
    const { personId, type, title} = req.body;

    if (!personId || !type || !req.file ) {
        throw new HttpError(400, 'personId, type, file обязательны');
    } 

    const pid = parseId(personId, 'personId');
    assertOneOf(type, ['photo', 'audio', 'video'], 'type');
  
    const result = await pool.query(
        `INSERT INTO media (person_id, type_media, title, file_path)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [pid, type, clean(title), req.file.filename]
    );
    
    res.status(201).json(result.rows[0]);
}));
/* ---------- Удаление медиа ---------- */
app.delete('/api/media/:id', asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const result = await pool.query('DELETE FROM media WHERE id_media = $1 RETURNING *', [id]);
    
    if (result.rowCount === 0) throw new HttpError(404, 'Медиа не найдено');
    
    const fs = await import('fs/promises');
    const filePath = path.join(__dirname, 'uploads', result.rows[0].file_path);
    try {
      await fs.unlink(filePath);
    } catch (err) {
      console.warn('Не удалось удалить файл:', err.message);
    }

    res.status(204).send();
}));
/* =================================
   Авторизация
================================= */
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
    const [salt, originalHex] = stored.split(':');
    if (!salt || !originalHex) return false;
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    return derived.length === original.length && crypto.timingSafeEqual(derived, original);
}

app.post('/api/users/login', async (req, res) => {
    const login = String(req.body?.login || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    try {
        const { rows } = await pool.query(
            'SELECT id, login, user_role, password_hash FROM users WHERE login = $1', [login]
        );
        const user = rows[0];
        if (!user || !verifyPassword(password, user.password_hash)) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }
        res.json({ user: { id: user.id, login: user.login, role: user.user_role } });
    } catch {
        res.status(500).json({ error: 'Ошибка входа' });
    }
});
/* =================================
   Общий обработчик ошибок 
================================= */
app.use((req, res) => res.status(404).json({ error: 'Маршрут не найден' }));
app.use((err, req, res, next) => {
    if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
    }
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Некорректный JSON' });
    }
    return handleDbError(err, res);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Сервер запущен на http://localhost:${PORT}`));