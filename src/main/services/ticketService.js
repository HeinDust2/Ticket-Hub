const db = require('../database')
 
function listTickets({ status = '', priority = '', search = '', requester = null } = {}) {
  let query = `
    SELECT c.*,
           e.patrimonio,
           e.marca_modelo,
           us.nome AS solicitante_nome,
           uo.nome AS operador_nome
    FROM chamados c
    LEFT JOIN equipamentos e ON c.equipamento_id = e.id
    LEFT JOIN usuarios us ON c.solicitante_id = us.id
    LEFT JOIN usuarios uo ON c.operador_id = uo.id
    WHERE 1=1
  `
  const params = []
 
  // Usuário comum: somente chamados abertos por ele (inclui chamados antigos sem solicitante_id)
  if (requester) {
    query += ` AND (
      c.solicitante_id = ?
      OR (c.solicitante_id IS NULL AND LOWER(c.solicitante) = LOWER(?))
    )`
    params.push(requester.id, requester.nome)
  }
 
  if (status && status !== 'Todos') {
    query += ' AND c.status = ?'
    params.push(status)
  }
 
  if (priority && priority !== 'Todas') {
    query += ' AND c.prioridade = ?'
    params.push(priority)
  }
 
  if (search.trim()) {
    query += ` AND (
      c.titulo LIKE ?
      OR c.solicitante LIKE ?
      OR COALESCE(us.nome, '') LIKE ?
      OR COALESCE(uo.nome, '') LIKE ?
      OR COALESCE(e.patrimonio, '') LIKE ?
    )`
    const term = `%${search.trim()}%`
    params.push(term, term, term, term, term)
  }
 
  query += ' ORDER BY c.id DESC'
  return db.prepare(query).all(...params)
}
 
function createTicket(ticket) {
  let solicitanteNome = ticket.solicitante?.trim() || ''
  let setorNome = ticket.setor?.trim() || null
  const solicitanteId = ticket.solicitante_id ? Number(ticket.solicitante_id) : null
  const operadorId = ticket.operador_id ? Number(ticket.operador_id) : null
 
  if (solicitanteId) {
    const user = db.prepare('SELECT nome, setor FROM usuarios WHERE id = ?').get(solicitanteId)
    if (user) {
      if (!solicitanteNome) solicitanteNome = user.nome
      if (!setorNome && user.setor) setorNome = user.setor
    }
  }
 
  let tecnicoNome = ticket.tecnico_responsavel?.trim() || null
  if (operadorId && !tecnicoNome) {
    const op = db.prepare('SELECT nome FROM usuarios WHERE id = ?').get(operadorId)
    if (op) tecnicoNome = op.nome
  }
 
  const stmt = db.prepare(`
    INSERT INTO chamados (
      titulo,
      descricao,
      prioridade,
      status,
      solicitante,
      solicitante_id,
      operador_id,
      setor,
      tecnico_responsavel,
      equipamento_id
    ) VALUES (?, ?, ?, 'Aberto', ?, ?, ?, ?, ?, ?)
  `)
 
  const result = stmt.run(
    ticket.titulo.trim(),
    ticket.descricao.trim(),
    ticket.prioridade || 'Média',
    solicitanteNome,
    solicitanteId,
    operadorId,
    setorNome,
    tecnicoNome,
    ticket.equipamento_id ? Number(ticket.equipamento_id) : null
  )
 
  return db.prepare('SELECT * FROM chamados WHERE id = ?').get(result.lastInsertRowid)
}
 
function updateTicketStatus(id, status, solucao = null, operadorId = null) {
  const isClosing = status === 'Fechado'
  const nota = typeof solucao === 'string' ? solucao.trim() : null
 
  if (isClosing && !nota) {
    throw new Error('Informe uma nota de fechamento para encerrar o chamado.')
  }
  const parsedOperatorId = operadorId ? Number(operadorId) : null
 
  let tecnicoNome = null
  if (parsedOperatorId) {
    const op = db.prepare('SELECT nome FROM usuarios WHERE id = ?').get(parsedOperatorId)
    if (op) tecnicoNome = op.nome
  }
 
  const stmt = db.prepare(`
    UPDATE chamados
    SET status = COALESCE(?, status),
        solucao = COALESCE(?, solucao),
        operador_id = COALESCE(?, operador_id),
        tecnico_responsavel = COALESCE(?, tecnico_responsavel),
        fechado_em = CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE fechado_em END
    WHERE id = ?
  `)
 
  stmt.run(status, nota || null, parsedOperatorId, tecnicoNome, isClosing ? 1 : 0, id)
  return db.prepare('SELECT * FROM chamados WHERE id = ?').get(id)
}
 
function addInteraction(ticketId, autor, mensagem) {
  const stmt = db.prepare(`
    INSERT INTO chamado_interacoes (chamado_id, autor, mensagem)
    VALUES (?, ?, ?)
  `)
  const result = stmt.run(ticketId, autor.trim(), mensagem.trim())
  return db.prepare('SELECT * FROM chamado_interacoes WHERE id = ?').get(result.lastInsertRowid)
}
 
function canAccessTicket(ticketId, user) {
  if (user.perfil === 'Operador') return true
  const row = db
    .prepare(
      `SELECT 1 FROM chamados
       WHERE id = ?
         AND (solicitante_id = ? OR (solicitante_id IS NULL AND LOWER(solicitante) = LOWER(?)))`
    )
    .get(ticketId, user.id, user.nome)
  return Boolean(row)
}
 
function getDashboardSummary(requester = null) {
  // Usuário comum: contadores apenas dos próprios chamados, sem dados de inventário
  const scope = requester
    ? ' AND (solicitante_id = ? OR (solicitante_id IS NULL AND LOWER(solicitante) = LOWER(?)))'
    : ''
  const scopeParams = requester ? [requester.id, requester.nome] : []
 
  const openTickets = db
    .prepare(`SELECT COUNT(*) AS total FROM chamados WHERE status != 'Fechado'${scope}`)
    .get(...scopeParams).total
  const criticalTickets = db
    .prepare(
      `SELECT COUNT(*) AS total FROM chamados WHERE prioridade = 'Crítica' AND status != 'Fechado'${scope}`
    )
    .get(...scopeParams).total
 
  if (requester) {
    return { openTickets, criticalTickets, totalAssets: 0, maintenanceAssets: 0 }
  }
 
  const totalAssets = db.prepare('SELECT COUNT(*) AS total FROM equipamentos').get().total
  const maintenanceAssets = db
    .prepare("SELECT COUNT(*) AS total FROM equipamentos WHERE status = 'Em Manutenção'")
    .get().total
 
  return {
    openTickets,
    criticalTickets,
    totalAssets,
    maintenanceAssets
  }
}
 
module.exports = {
  listTickets,
  createTicket,
  updateTicketStatus,
  addInteraction,
  canAccessTicket,
  getDashboardSummary
}
 
