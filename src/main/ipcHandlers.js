const { ipcMain } = require('electron')
const ticketService = require('./services/ticketService')
const inventoryService = require('./services/inventoryService')
const userService = require('./services/userService')

// Sessão mantida no processo principal: as permissões não dependem do que o renderer envia.
let session = null

function requireSession() {
  if (!session) throw new Error('Faça login para continuar.')
  return session
}

function requireOperator() {
  const user = requireSession()
  if (user.perfil !== 'Operador') throw new Error('Ação permitida apenas para Operadores.')
  return user
}

function registerIpcHandlers() {
  userService.ensureDefaultOperator()

  // Auth
  ipcMain.handle('auth:login', (_, credentials) => {
    const user = userService.login(credentials)
    session = user
    return user
  })
  ipcMain.handle('auth:logout', () => {
    session = null
  })

  // Dashboard
  ipcMain.handle('dashboard:summary', () => {
    const user = requireSession()
    return ticketService.getDashboardSummary(user.perfil === 'Operador' ? null : user)
  })

  // Chamados
  ipcMain.handle('tickets:list', (_, filters) => {
    const user = requireSession()
    const requester = user.perfil === 'Operador' ? null : { id: user.id, nome: user.nome }
    return ticketService.listTickets({ ...(filters || {}), requester })
  })

  ipcMain.handle('tickets:create', (_, data) => {
    const user = requireSession()
    if (user.perfil === 'Operador') return ticketService.createTicket(data)

    // Usuário comum só abre chamado em seu próprio nome e não atribui operador
    return ticketService.createTicket({
      ...data,
      solicitante_id: user.id,
      solicitante: user.nome,
      operador_id: null
    })
  })

  ipcMain.handle('tickets:update-status', (_, { id, status, solucao, operadorId }) => {
    requireOperator()
    return ticketService.updateTicketStatus(id, status, solucao, operadorId)
  })

  ipcMain.handle('tickets:add-interaction', (_, { ticketId, mensagem }) => {
    const user = requireSession()
    if (!ticketService.canAccessTicket(ticketId, user)) {
      throw new Error('Você não tem acesso a este chamado.')
    }
    return ticketService.addInteraction(ticketId, user.nome, mensagem)
  })

  // Inventário
  ipcMain.handle('assets:list', (_, filters) => {
    const user = requireSession()
    const list = inventoryService.listAssets(filters)
    if (user.perfil === 'Operador') return list
    // Usuário comum enxerga apenas os equipamentos sob sua responsabilidade
    return list.filter((a) => (a.responsavel || '').toLowerCase() === user.nome.toLowerCase())
  })
  ipcMain.handle('assets:create', (_, data) => {
    requireOperator()
    return inventoryService.createAsset(data)
  })
  ipcMain.handle('assets:update-status', (_, { id, status, responsavel, setor }) => {
    requireOperator()
    return inventoryService.updateAssetStatus(id, status, responsavel, setor)
  })
  ipcMain.handle('assets:history', (_, assetId) => {
    requireOperator()
    return inventoryService.getAssetHistory(assetId)
  })

  // Usuários
  ipcMain.handle('users:list', (_, filters) => {
    const user = requireSession()
    if (user.perfil === 'Operador') return userService.listUsers(filters)
    return userService.listUsers().filter((u) => u.id === user.id)
  })
  ipcMain.handle('users:create', (_, data) => {
    requireOperator()
    return userService.createUser(data)
  })
  ipcMain.handle('users:update', (_, { id, data }) => {
    requireOperator()
    return userService.updateUser(id, data)
  })
  ipcMain.handle('users:details', (_, userId) => {
    requireOperator()
    return userService.getUserDetails(userId)
  })
}

module.exports = { registerIpcHandlers }
