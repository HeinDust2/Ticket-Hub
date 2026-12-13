const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  // Auth
  login: (credentials) => ipcRenderer.invoke('auth:login', credentials),
  logout: () => ipcRenderer.invoke('auth:logout'),

  // Dashboard
  getDashboardSummary: () => ipcRenderer.invoke('dashboard:summary'),

  // Chamados
  listTickets: (filters) => ipcRenderer.invoke('tickets:list', filters),
  createTicket: (data) => ipcRenderer.invoke('tickets:create', data),
  updateTicketStatus: (payload) => ipcRenderer.invoke('tickets:update-status', payload),
  addInteraction: (payload) => ipcRenderer.invoke('tickets:add-interaction', payload),

  // Inventário
  listAssets: (filters) => ipcRenderer.invoke('assets:list', filters),
  createAsset: (data) => ipcRenderer.invoke('assets:create', data),
  updateAssetStatus: (payload) => ipcRenderer.invoke('assets:update-status', payload),
  getAssetHistory: (assetId) => ipcRenderer.invoke('assets:history', assetId),

  // Usuários
  listUsers: (filters) => ipcRenderer.invoke('users:list', filters),
  createUser: (data) => ipcRenderer.invoke('users:create', data),
  updateUser: (id, data) => ipcRenderer.invoke('users:update', { id, data }),
  getUserDetails: (userId) => ipcRenderer.invoke('users:details', userId)
})
