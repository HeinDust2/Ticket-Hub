const crypto = require('node:crypto')
const db = require('../database')

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false
  const [salt, originalHex] = storedHash.split(':')
  const derivedBuf = crypto.scryptSync(String(password), salt, 64)
  const originalBuf = Buffer.from(originalHex, 'hex')
  if (derivedBuf.length !== originalBuf.length) return false
  return crypto.timingSafeEqual(derivedBuf, originalBuf)
}

function sanitizeUser(row) {
  if (!row) return null
  const { senha_hash, ...safe } = row
  return safe
}

function ensureDefaultOperator() {
  const defaultHash = hashPassword('1234')

  db.prepare(`
    UPDATE usuarios
    SET status = 'Ativo'
    WHERE status IS NULL OR TRIM(status) = ''
  `).run()

  db.prepare(`
    UPDATE usuarios
    SET senha_hash = ?
    WHERE senha_hash IS NULL OR TRIM(senha_hash) = '' OR senha_hash NOT LIKE '%:%'
  `).run(defaultHash)

  const op = db.prepare("SELECT id FROM usuarios WHERE perfil = 'Operador' LIMIT 1").get()
  if (!op) {
    db.prepare(`
      INSERT INTO usuarios (nome, email, senha_hash, matricula, perfil, cargo, setor, status)
      VALUES (?, ?, ?, ?, 'Operador', 'Suporte TI', 'TI', 'Ativo')
    `).run('Operador Padrão', 'operador@local', defaultHash, 'OP-001')
  }
}

function login({ identifier, senha }) {
  ensureDefaultOperator()
  const key = String(identifier || '').trim()
  if (!key || !senha) {
    throw new Error('Informe usuário/e-mail/matrícula e senha.')
  }

  const user = db
    .prepare(`
      SELECT * FROM usuarios
      WHERE status = 'Ativo'
        AND (
          LOWER(nome) = LOWER(?)
          OR LOWER(COALESCE(email, '')) = LOWER(?)
          OR LOWER(COALESCE(matricula, '')) = LOWER(?)
        )
      LIMIT 1
    `)
    .get(key, key, key)

  if (!user || !verifyPassword(senha, user.senha_hash)) {
    throw new Error('Credenciais inválidas ou usuário inativo.')
  }

  return sanitizeUser(user)
}

function listUsers({ search = '', perfil = '', status = '' } = {}) {
  ensureDefaultOperator()
  let query = 'SELECT * FROM usuarios WHERE 1=1'
  const params = []

  if (search.trim()) {
    query += ` AND (
      nome LIKE ? OR email LIKE ? OR matricula LIKE ? OR setor LIKE ? OR cargo LIKE ?
    )`
    const term = `%${search.trim()}%`
    params.push(term, term, term, term, term)
  }

  if (perfil && perfil !== 'Todos') {
    query += ' AND perfil = ?'
    params.push(perfil)
  }

  if (status && status !== 'Todos') {
    query += ' AND status = ?'
    params.push(status)
  }

  query += ' ORDER BY nome ASC, id DESC'
  return db.prepare(query).all(...params).map(sanitizeUser)
}

function createUser(user) {
  const passwordToHash = user.senha?.trim() || '1234'
  const stmt = db.prepare(`
    INSERT INTO usuarios (
      nome, email, senha_hash, matricula, perfil, cargo, setor, telefone, turno, status, observacoes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const result = stmt.run(
    user.nome.trim(),
    user.email?.trim() || null,
    hashPassword(passwordToHash),
    user.matricula?.trim() || null,
    user.perfil === 'Operador' ? 'Operador' : 'Comum',
    user.cargo?.trim() || null,
    user.setor?.trim() || null,
    user.telefone?.trim() || null,
    user.turno?.trim() || null,
    user.status || 'Ativo',
    user.observacoes?.trim() || null
  )

  return sanitizeUser(db.prepare('SELECT * FROM usuarios WHERE id = ?').get(result.lastInsertRowid))
}

function updateUser(id, user) {
  const existing = db.prepare('SELECT senha_hash FROM usuarios WHERE id = ?').get(id)
  const nextHash = user.senha?.trim() ? hashPassword(user.senha.trim()) : existing?.senha_hash || null

  const stmt = db.prepare(`
    UPDATE usuarios
    SET nome = ?,
        email = ?,
        senha_hash = ?,
        matricula = ?,
        perfil = ?,
        cargo = ?,
        setor = ?,
        telefone = ?,
        turno = ?,
        status = ?,
        observacoes = ?,
        atualizado_em = CURRENT_TIMESTAMP
    WHERE id = ?
  `)

  stmt.run(
    user.nome.trim(),
    user.email?.trim() || null,
    nextHash,
    user.matricula?.trim() || null,
    user.perfil === 'Operador' ? 'Operador' : 'Comum',
    user.cargo?.trim() || null,
    user.setor?.trim() || null,
    user.telefone?.trim() || null,
    user.turno?.trim() || null,
    user.status || 'Ativo',
    user.observacoes?.trim() || null,
    id
  )

  return sanitizeUser(db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id))
}

function getUserDetails(userId) {
  const user = sanitizeUser(db.prepare('SELECT * FROM usuarios WHERE id = ?').get(userId))
  if (!user) return null

  const ticketsOpened = db
    .prepare(
      `
      SELECT id, titulo, status, prioridade, aberto_em
      FROM chamados
      WHERE solicitante_id = ? OR LOWER(solicitante) = LOWER(?)
      ORDER BY id DESC
      LIMIT 10
    `
    )
    .all(userId, user.nome)

  const ticketsHandled = db
    .prepare(
      `
      SELECT id, titulo, status, prioridade, aberto_em
      FROM chamados
      WHERE operador_id = ? OR LOWER(COALESCE(tecnico_responsavel, '')) = LOWER(?)
      ORDER BY id DESC
      LIMIT 10
    `
    )
    .all(userId, user.nome)

  const assets = db
    .prepare(
      `
      SELECT id, patrimonio, tipo, marca_modelo, status
      FROM equipamentos
      WHERE LOWER(COALESCE(responsavel, '')) = LOWER(?)
      ORDER BY id DESC
    `
    )
    .all(user.nome)

  return {
    user,
    ticketsOpened,
    ticketsHandled,
    assets
  }
}

module.exports = {
  ensureDefaultOperator,
  login,
  listUsers,
  createUser,
  updateUser,
  getUserDetails
}

