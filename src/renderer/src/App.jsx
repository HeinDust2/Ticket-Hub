import { useEffect, useState } from 'react'
import { LayoutDashboard, Ticket, Laptop, Users, Plus, CheckCircle2, Wrench, LogOut } from 'lucide-react'
import LoginPage from './LoginPage'
import UsersPage from './UsersPage'
import './App.css'

const EMPTY_TICKET_FORM = {
  titulo: '',
  descricao: '',
  prioridade: 'Média',
  solicitante_id: '',
  solicitante: '',
  operador_id: '',
  setor: '',
  equipamento_id: ''
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const isOperator = currentUser?.perfil === 'Operador'

  const [tab, setTab] = useState('dashboard')
  const [summary, setSummary] = useState({
    openTickets: 0,
    criticalTickets: 0,
    totalAssets: 0,
    maintenanceAssets: 0
  })

  const [tickets, setTickets] = useState([])
  const [assets, setAssets] = useState([])
  const [users, setUsers] = useState([])

  const [ticketFilter, setTicketFilter] = useState({ status: 'Todos', search: '' })
  const [assetFilter, setAssetFilter] = useState({ status: 'Todos', search: '' })

  const [showTicketModal, setShowTicketModal] = useState(false)
  const [showAssetModal, setShowAssetModal] = useState(false)
  const [attendanceModal, setAttendanceModal] = useState({
    open: false,
    ticket: null,
    operadorId: '',
    solucao: ''
  })

  const [closeModal, setCloseModal] = useState({ open: false, ticket: null, nota: '', saving: false })

  const [ticketForm, setTicketForm] = useState(EMPTY_TICKET_FORM)
  const [assetForm, setAssetForm] = useState({
    patrimonio: '',
    tipo: 'Notebook',
    marca_modelo: '',
    numero_serie: '',
    responsavel: '',
    setor: '',
    especificacoes: ''
  })

  const commonUsers = users.filter((u) => u.perfil === 'Comum' && u.status === 'Ativo')
  const operators = users.filter((u) => u.perfil === 'Operador' && u.status === 'Ativo')

  async function loadAll() {
    if (!currentUser) return
    const [sum, tList, aList, uList] = await Promise.all([
      window.api.getDashboardSummary(),
      window.api.listTickets(ticketFilter),
      window.api.listAssets(assetFilter),
      window.api.listUsers({ status: 'Ativo' })
    ])
    setSummary(sum)
    setTickets(tList)
    setAssets(aList)
    setUsers(uList)
  }

  useEffect(() => {
    loadAll()
  }, [currentUser, tab, ticketFilter, assetFilter])

  async function handleLogout() {
    await window.api.logout()
    setCurrentUser(null)
    setTab('dashboard')
    setTickets([])
    setAssets([])
    setUsers([])
  }

  function openNewTicketModal() {
    if (!isOperator && currentUser) {
      setTicketForm({
        ...EMPTY_TICKET_FORM,
        solicitante_id: String(currentUser.id),
        solicitante: currentUser.nome,
        setor: currentUser.setor || ''
      })
    } else {
      setTicketForm(EMPTY_TICKET_FORM)
    }
    setShowTicketModal(true)
  }

  function handleSelectRequester(userId) {
    const selected = users.find((u) => String(u.id) === String(userId))
    setTicketForm((prev) => ({
      ...prev,
      solicitante_id: userId,
      solicitante: selected ? selected.nome : prev.solicitante,
      setor: selected?.setor ? selected.setor : prev.setor
    }))
  }

  async function handleCreateTicket(e) {
    e.preventDefault()
    if (!ticketForm.titulo.trim() || !ticketForm.solicitante.trim()) return

    await window.api.createTicket({
      ...ticketForm,
      solicitante_id: ticketForm.solicitante_id ? Number(ticketForm.solicitante_id) : null,
      operador_id: isOperator && ticketForm.operador_id ? Number(ticketForm.operador_id) : null,
      equipamento_id: ticketForm.equipamento_id ? Number(ticketForm.equipamento_id) : null
    })

    setTicketForm(EMPTY_TICKET_FORM)
    setShowTicketModal(false)
    loadAll()
  }

  function openAttendModal(ticket) {
    if (!isOperator) return
    setAttendanceModal({
      open: true,
      ticket,
      operadorId: ticket.operador_id
        ? String(ticket.operador_id)
        : String(currentUser?.id || operators[0]?.id || ''),
      solucao: ticket.solucao || ''
    })
  }

  async function handleSaveAttendance(e) {
    e.preventDefault()
    if (!isOperator || !attendanceModal.ticket) return

    await window.api.updateTicketStatus({
      id: attendanceModal.ticket.id,
      status: 'Em Atendimento',
      operadorId: attendanceModal.operadorId ? Number(attendanceModal.operadorId) : null
    })

    setAttendanceModal({ open: false, ticket: null, operadorId: '', solucao: '' })
    loadAll()
  }

  function openCloseModal(ticket) {
    if (!isOperator) return
    setCloseModal({ open: true, ticket, nota: ticket.solucao || '', saving: false })
  }

  async function handleConfirmClose(e) {
    e.preventDefault()
    if (!isOperator || !closeModal.ticket) return

    const nota = closeModal.nota.trim()
    if (!nota) return

    const ticket = closeModal.ticket
    setCloseModal((prev) => ({ ...prev, saving: true }))
    try {
      await window.api.updateTicketStatus({
        id: ticket.id,
        status: 'Fechado',
        solucao: nota,
        operadorId: ticket.operador_id || currentUser?.id || (operators[0] ? operators[0].id : null)
      })
      setCloseModal({ open: false, ticket: null, nota: '', saving: false })
      loadAll()
    } catch {
      setCloseModal((prev) => ({ ...prev, saving: false }))
      alert('Não foi possível fechar o chamado. Tente novamente.')
    }
  }

  async function handleCreateAsset(e) {
    e.preventDefault()
    if (!isOperator || !assetForm.patrimonio || !assetForm.marca_modelo) return

    try {
      await window.api.createAsset(assetForm)
      setAssetForm({
        patrimonio: '',
        tipo: 'Notebook',
        marca_modelo: '',
        numero_serie: '',
        responsavel: '',
        setor: '',
        especificacoes: ''
      })
      setShowAssetModal(false)
      loadAll()
    } catch {
      alert('Erro ao cadastrar equipamento (verifique se o patrimônio já existe).')
    }
  }

  async function handleToggleAssetMaintenance(asset) {
    if (!isOperator) return
    const nextStatus = asset.status === 'Ativo' ? 'Em Manutenção' : 'Ativo'
    await window.api.updateAssetStatus({ id: asset.id, status: nextStatus })
    loadAll()
  }

  if (!currentUser) {
    return <LoginPage onLoginSuccess={(user) => setCurrentUser(user)} />
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <Ticket size={22} color="#3b82f6" />
          <span>Ticket-Hub</span>
        </div>

        <div style={{ padding: '0 10px 16px', marginBottom: 12, borderBottom: '1px solid #1e293b' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{currentUser.nome}</div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Perfil: {currentUser.perfil}</div>
        </div>

        <button
          className={`nav-btn ${tab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setTab('dashboard')}
        >
          <LayoutDashboard size={18} />
          Dashboard
        </button>

        <button
          className={`nav-btn ${tab === 'tickets' ? 'active' : ''}`}
          onClick={() => setTab('tickets')}
        >
          <Ticket size={18} />
          Chamados
        </button>

        {isOperator && (
          <button
            className={`nav-btn ${tab === 'inventory' ? 'active' : ''}`}
            onClick={() => setTab('inventory')}
          >
            <Laptop size={18} />
            Inventário
          </button>
        )}

        {isOperator && (
          <button
            className={`nav-btn ${tab === 'users' ? 'active' : ''}`}
            onClick={() => setTab('users')}
          >
            <Users size={18} />
            Usuários
          </button>
        )}

        <button className="nav-btn" onClick={handleLogout} style={{ marginTop: 'auto' }}>
          <LogOut size={18} />
          Sair
        </button>
      </aside>

      <main className="content">
        {tab === 'dashboard' && (
          <>
            <div className="header-bar">
              <h2>Visão Geral</h2>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-primary" onClick={openNewTicketModal}>
                  <Plus size={16} /> Novo Chamado
                </button>
                {isOperator && (
                  <button className="btn-secondary" onClick={() => setShowAssetModal(true)}>
                    + Novo Equipamento
                  </button>
                )}
              </div>
            </div>

            <div className="cards-grid">
              <div className="card">
                <div className="card-title">Chamados em Aberto</div>
                <div className="card-value">{summary.openTickets}</div>
              </div>
              <div className="card">
                <div className="card-title">Chamados Críticos</div>
                <div className="card-value" style={{ color: '#dc2626' }}>
                  {summary.criticalTickets}
                </div>
              </div>
              {isOperator && (
                <div className="card">
                  <div className="card-title">Total de Equipamentos</div>
                  <div className="card-value">{summary.totalAssets}</div>
                </div>
              )}
              {isOperator && (
                <div className="card">
                  <div className="card-title">Em Manutenção</div>
                  <div className="card-value" style={{ color: '#d97706' }}>
                    {summary.maintenanceAssets}
                  </div>
                </div>
              )}
            </div>

            <h3 style={{ marginBottom: 12 }}>{isOperator ? 'Últimos Chamados' : 'Meus Últimos Chamados'}</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Título</th>
                    <th>Solicitante</th>
                    <th>Operador</th>
                    <th>Patrimônio</th>
                    <th>Prioridade</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.slice(0, 6).map((t) => (
                    <tr key={t.id}>
                      <td>#{t.id}</td>
                      <td>{t.titulo}</td>
                      <td>{t.solicitante_nome || t.solicitante}</td>
                      <td>{t.operador_nome || t.tecnico_responsavel || '-'}</td>
                      <td>{t.patrimonio || '-'}</td>
                      <td>
                        <span
                          className={`badge badge-${t.prioridade
                            .toLowerCase()
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '')}`}
                        >
                          {t.prioridade}
                        </span>
                      </td>
                      <td>{t.status}</td>
                    </tr>
                  ))}
                  {tickets.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', color: '#64748b' }}>
                        Nenhum chamado registrado ainda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'tickets' && (
          <>
            <div className="header-bar">
              <h2>{isOperator ? 'Chamados de Suporte' : 'Meus Chamados'}</h2>
              <button className="btn-primary" onClick={openNewTicketModal}>
                <Plus size={16} /> Abrir Chamado
              </button>
            </div>

            <div className="toolbar">
              <input
                className="input"
                placeholder="Buscar por título, solicitante, operador ou patrimônio..."
                value={ticketFilter.search}
                onChange={(e) => setTicketFilter({ ...ticketFilter, search: e.target.value })}
              />
              <select
                className="select"
                value={ticketFilter.status}
                onChange={(e) => setTicketFilter({ ...ticketFilter, status: e.target.value })}
              >
                <option value="Todos">Todos os Status</option>
                <option value="Aberto">Aberto</option>
                <option value="Em Atendimento">Em Atendimento</option>
                <option value="Fechado">Fechado</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Título</th>
                    <th>Solicitante / Setor</th>
                    <th>Operador</th>
                    <th>Equipamento</th>
                    <th>Prioridade</th>
                    <th>Status</th>
                    {isOperator && <th>Ações</th>}
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id}>
                      <td>#{t.id}</td>
                      <td>
                        <strong>{t.titulo}</strong>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{t.descricao}</div>
                        {t.status === 'Fechado' && t.solucao && (
                          <div style={{ fontSize: '0.8rem', color: '#166534', marginTop: 4 }}>
                            <strong>Nota de fechamento:</strong> {t.solucao}
                          </div>
                        )}
                      </td>
                      <td>
                        {t.solicitante_nome || t.solicitante} {t.setor ? `(${t.setor})` : ''}
                      </td>
                      <td>{t.operador_nome || t.tecnico_responsavel || 'Não atribuído'}</td>
                      <td>{t.patrimonio ? `${t.patrimonio} - ${t.marca_modelo}` : '-'}</td>
                      <td>{t.prioridade}</td>
                      <td>{t.status}</td>
                      {isOperator && (
                        <td style={{ display: 'flex', gap: 6 }}>
                          {t.status !== 'Fechado' && (
                            <button className="btn-secondary" onClick={() => openAttendModal(t)}>
                              Atender
                            </button>
                          )}
                          {t.status !== 'Fechado' && (
                            <button className="btn-secondary" onClick={() => openCloseModal(t)}>
                              <CheckCircle2 size={14} style={{ verticalAlign: 'middle' }} /> Fechar
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'inventory' && isOperator && (
          <>
            <div className="header-bar">
              <h2>Inventário de Equipamentos</h2>
              <button className="btn-primary" onClick={() => setShowAssetModal(true)}>
                <Plus size={16} /> Cadastrar Ativo
              </button>
            </div>

            <div className="toolbar">
              <input
                className="input"
                placeholder="Buscar por patrimônio, modelo, série ou responsável..."
                value={assetFilter.search}
                onChange={(e) => setAssetFilter({ ...assetFilter, search: e.target.value })}
              />
              <select
                className="select"
                value={assetFilter.status}
                onChange={(e) => setAssetFilter({ ...assetFilter, status: e.target.value })}
              >
                <option value="Todos">Todos os Status</option>
                <option value="Ativo">Ativo</option>
                <option value="Em Manutenção">Em Manutenção</option>
                <option value="Estoque">Estoque</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Patrimônio</th>
                    <th>Tipo / Modelo</th>
                    <th>Nº Série</th>
                    <th>Responsável / Setor</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <strong>{a.patrimonio}</strong>
                      </td>
                      <td>
                        {a.tipo} — {a.marca_modelo}
                      </td>
                      <td>{a.numero_serie || '-'}</td>
                      <td>
                        {a.responsavel || 'Sem vínculo'} {a.setor ? `(${a.setor})` : ''}
                      </td>
                      <td>{a.status}</td>
                      <td>
                        <button
                          className="btn-secondary"
                          onClick={() => handleToggleAssetMaintenance(a)}
                        >
                          <Wrench size={14} style={{ verticalAlign: 'middle' }} />{' '}
                          {a.status === 'Ativo' ? 'Enviar Manutenção' : 'Ativar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'users' && isOperator && <UsersPage />}
      </main>

      {/* Modal Novo Chamado */}
      {showTicketModal && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleCreateTicket}>
            <h3>Abrir Novo Chamado</h3>

            <input
              className="input"
              placeholder="Título do problema *"
              required
              value={ticketForm.titulo}
              onChange={(e) => setTicketForm({ ...ticketForm, titulo: e.target.value })}
            />

            <textarea
              className="textarea"
              rows="3"
              placeholder="Descrição detalhada *"
              required
              value={ticketForm.descricao}
              onChange={(e) => setTicketForm({ ...ticketForm, descricao: e.target.value })}
            />

            {isOperator && (
              <select
                className="select"
                value={ticketForm.solicitante_id}
                onChange={(e) => handleSelectRequester(e.target.value)}
              >
                <option value="">Selecionar Usuário Comum cadastrado (opcional)</option>
                {commonUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome} {u.setor ? `- ${u.setor}` : ''}
                  </option>
                ))}
              </select>
            )}

            <input
              className="input"
              placeholder="Nome do Solicitante *"
              required
              disabled={!isOperator}
              value={ticketForm.solicitante}
              onChange={(e) => setTicketForm({ ...ticketForm, solicitante: e.target.value })}
            />

            {isOperator && (
              <select
                className="select"
                value={ticketForm.operador_id}
                onChange={(e) => setTicketForm({ ...ticketForm, operador_id: e.target.value })}
              >
                <option value="">Atribuir Operador responsável (opcional)</option>
                {operators.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.nome} {op.setor ? `(${op.setor})` : ''}
                  </option>
                ))}
              </select>
            )}

            <input
              className="input"
              placeholder="Setor (ex: Financeiro)"
              value={ticketForm.setor}
              onChange={(e) => setTicketForm({ ...ticketForm, setor: e.target.value })}
            />

            <select
              className="select"
              value={ticketForm.prioridade}
              onChange={(e) => setTicketForm({ ...ticketForm, prioridade: e.target.value })}
            >
              <option value="Baixa">Prioridade: Baixa</option>
              <option value="Média">Prioridade: Média</option>
              <option value="Alta">Prioridade: Alta</option>
              <option value="Crítica">Prioridade: Crítica</option>
            </select>

            <select
              className="select"
              value={ticketForm.equipamento_id}
              onChange={(e) => setTicketForm({ ...ticketForm, equipamento_id: e.target.value })}
            >
              <option value="">Vincular equipamento (opcional)</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.patrimonio} - {a.marca_modelo}
                </option>
              ))}
            </select>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowTicketModal(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                Salvar Chamado
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Atribuir Operador / Em Atendimento */}
      {attendanceModal.open && isOperator && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleSaveAttendance}>
            <h3>Atender Chamado #{attendanceModal.ticket?.id}</h3>
            <p style={{ fontSize: '0.88rem', color: '#475569' }}>
              {attendanceModal.ticket?.titulo}
            </p>

            <select
              className="select"
              value={attendanceModal.operadorId}
              onChange={(e) =>
                setAttendanceModal((prev) => ({ ...prev, operadorId: e.target.value }))
              }
            >
              <option value="">Sem operador específico</option>
              {operators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.nome} {op.cargo ? `— ${op.cargo}` : ''}
                </option>
              ))}
            </select>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  setAttendanceModal({ open: false, ticket: null, operadorId: '', solucao: '' })
                }
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                Iniciar Atendimento
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Fechar Chamado */}
      {closeModal.open && isOperator && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleConfirmClose}>
            <h3>Fechar Chamado #{closeModal.ticket?.id}</h3>
            <p style={{ fontSize: '0.88rem', color: '#475569' }}>{closeModal.ticket?.titulo}</p>

            <textarea
              className="textarea"
              rows="4"
              autoFocus
              required
              placeholder="Nota de fechamento: descreva a solução aplicada *"
              value={closeModal.nota}
              onChange={(e) => setCloseModal((prev) => ({ ...prev, nota: e.target.value }))}
            />

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setCloseModal({ open: false, ticket: null, nota: '', saving: false })}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={closeModal.saving || !closeModal.nota.trim()}
              >
                Fechar Chamado
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Novo Equipamento */}
      {showAssetModal && isOperator && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleCreateAsset}>
            <h3>Cadastrar Equipamento</h3>
            <input
              className="input"
              placeholder="Patrimônio (ex: TI-001) *"
              required
              value={assetForm.patrimonio}
              onChange={(e) => setAssetForm({ ...assetForm, patrimonio: e.target.value })}
            />
            <select
              className="select"
              value={assetForm.tipo}
              onChange={(e) => setAssetForm({ ...assetForm, tipo: e.target.value })}
            >
              <option value="Notebook">Notebook</option>
              <option value="Desktop">Desktop</option>
              <option value="Monitor">Monitor</option>
              <option value="Impressora">Impressora</option>
              <option value="Rede/Switch">Rede / Switch</option>
            </select>
            <input
              className="input"
              placeholder="Marca / Modelo (ex: Dell Vostro 3481) *"
              required
              value={assetForm.marca_modelo}
              onChange={(e) => setAssetForm({ ...assetForm, marca_modelo: e.target.value })}
            />
            <input
              className="input"
              placeholder="Número de Série"
              value={assetForm.numero_serie}
              onChange={(e) => setAssetForm({ ...assetForm, numero_serie: e.target.value })}
            />
            <input
              className="input"
              placeholder="Responsável"
              value={assetForm.responsavel}
              onChange={(e) => setAssetForm({ ...assetForm, responsavel: e.target.value })}
            />
            <input
              className="input"
              placeholder="Setor"
              value={assetForm.setor}
              onChange={(e) => setAssetForm({ ...assetForm, setor: e.target.value })}
            />

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowAssetModal(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                Salvar Ativo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
