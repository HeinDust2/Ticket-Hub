import { Fragment, useEffect, useState } from 'react'
import { Plus, Pencil, ChevronDown, ChevronRight, UserCheck, Shield } from 'lucide-react'

const EMPTY_FORM = {
  nome: '',
  email: '',
  senha: '',
  matricula: '',
  perfil: 'Comum',
  cargo: '',
  setor: '',
  telefone: '',
  turno: 'Comercial',
  status: 'Ativo',
  observacoes: ''
}

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [filter, setFilter] = useState({ search: '', perfil: 'Todos', status: 'Todos' })

  // Linha expandida e detalhes carregados por ID
  const [expandedId, setExpandedId] = useState(null)
  const [detailsMap, setDetailsMap] = useState({})

  // Modal de criar/editar
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  async function loadUsers() {
    const list = await window.api.listUsers(filter)
    setUsers(list)
  }

  useEffect(() => {
    loadUsers()
  }, [filter])

  async function handleToggleExpand(userId) {
    if (expandedId === userId) {
      setExpandedId(null)
      return
    }
    setExpandedId(userId)

    const details = await window.api.getUserDetails(userId)
    setDetailsMap((prev) => ({ ...prev, [userId]: details }))
  }

  function openCreateModal() {
    setEditingUser(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  function openEditModal(e, user) {
    e.stopPropagation()
    setEditingUser(user)
    setForm({
      nome: user.nome || '',
      email: user.email || '',
      senha: '',
      matricula: user.matricula || '',
      perfil: user.perfil || 'Comum',
      cargo: user.cargo || '',
      setor: user.setor || '',
      telefone: user.telefone || '',
      turno: user.turno || 'Comercial',
      status: user.status || 'Ativo',
      observacoes: user.observacoes || ''
    })
    setModalOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.nome.trim()) return

    if (editingUser) {
      await window.api.updateUser(editingUser.id, form)
      if (expandedId === editingUser.id) {
        const refreshed = await window.api.getUserDetails(editingUser.id)
        setDetailsMap((prev) => ({ ...prev, [editingUser.id]: refreshed }))
      }
    } else {
      await window.api.createUser(form)
    }

    setModalOpen(false)
    setEditingUser(null)
    setForm(EMPTY_FORM)
    await loadUsers()
  }

  return (
    <>
      <div className="header-bar">
        <h2>Usuários e Operadores</h2>
        <button className="btn-primary" onClick={openCreateModal}>
          <Plus size={16} /> Novo Usuário
        </button>
      </div>

      <div className="toolbar">
        <input
          className="input"
          placeholder="Buscar por nome, e-mail, matrícula, cargo ou setor..."
          value={filter.search}
          onChange={(e) => setFilter({ ...filter, search: e.target.value })}
        />
        <select
          className="select"
          value={filter.perfil}
          onChange={(e) => setFilter({ ...filter, perfil: e.target.value })}
        >
          <option value="Todos">Todos os Perfis</option>
          <option value="Comum">Usuário Comum</option>
          <option value="Operador">Operador</option>
        </select>
        <select
          className="select"
          value={filter.status}
          onChange={(e) => setFilter({ ...filter, status: e.target.value })}
        >
          <option value="Todos">Todos os Status</option>
          <option value="Ativo">Ativo</option>
          <option value="Inativo">Inativo</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: 36 }}></th>
              <th>Nome</th>
              <th>Perfil</th>
              <th>Setor / Cargo</th>
              <th>E-mail</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isExpanded = expandedId === u.id
              const extra = detailsMap[u.id]

              return (
                <Fragment key={u.id}>
                  <tr
                    className="row-clickable"
                    onClick={() => handleToggleExpand(u.id)}
                  >
                    <td>
                      {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </td>
                    <td>
                      <strong>{u.nome}</strong>
                      {u.matricula && (
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          Matrícula: {u.matricula}
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          u.perfil === 'Operador' ? 'badge-operador' : 'badge-comum'
                        }`}
                      >
                        {u.perfil === 'Operador' ? (
                          <Shield size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        ) : (
                          <UserCheck size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        )}
                        {u.perfil}
                      </span>
                    </td>
                    <td>
                      {u.setor || '-'}
                      {u.cargo && (
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{u.cargo}</div>
                      )}
                    </td>
                    <td>{u.email || '-'}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.status === 'Ativo' ? 'badge-fechado' : 'badge-inativo'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-secondary"
                        onClick={(e) => openEditModal(e, u)}
                      >
                        <Pencil size={13} style={{ verticalAlign: 'middle' }} /> Editar
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="expand-row">
                      <td colSpan="7">
                        <div className="expand-grid">
                          <div>
                            <div className="expand-label">Contato e Turno</div>
                            <div>Telefone/Ramal: {extra?.user?.telefone || '-'}</div>
                            <div>Turno: {extra?.user?.turno || '-'}</div>
                          </div>

                          <div>
                            <div className="expand-label">Observações</div>
                            <div>{extra?.user?.observacoes || 'Sem observações registradas.'}</div>
                          </div>

                          <div>
                            <div className="expand-label">
                              Equipamentos Vinculados ({extra?.assets?.length || 0})
                            </div>
                            {extra?.assets?.length ? (
                              extra.assets.map((eq) => (
                                <div key={eq.id} style={{ fontSize: '0.85rem' }}>
                                  <strong>{eq.patrimonio}</strong> — {eq.marca_modelo} ({eq.status})
                                </div>
                              ))
                            ) : (
                              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                Nenhum equipamento vinculado.
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="expand-label">
                              {u.perfil === 'Operador'
                                ? `Chamados Atendidos (${extra?.ticketsHandled?.length || 0})`
                                : `Chamados Abertos (${extra?.ticketsOpened?.length || 0})`}
                            </div>
                            {(u.perfil === 'Operador'
                              ? extra?.ticketsHandled
                              : extra?.ticketsOpened
                            )?.length ? (
                              (u.perfil === 'Operador'
                                ? extra.ticketsHandled
                                : extra.ticketsOpened
                              ).map((ch) => (
                                <div key={ch.id} style={{ fontSize: '0.85rem' }}>
                                  #{ch.id} {ch.titulo} — <em>{ch.status}</em>
                                </div>
                              ))
                            ) : (
                              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                Nenhum chamado encontrado.
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}

            {users.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', color: '#64748b' }}>
                  Nenhum usuário cadastrado com os filtros atuais.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={handleSubmit}>
            <h3>{editingUser ? `Editar Usuário #${editingUser.id}` : 'Cadastrar Usuário'}</h3>

            <input
              className="input"
              placeholder="Nome completo *"
              required
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
            />

            <div style={{ display: 'flex', gap: 10 }}>
              <select
                className="select"
                style={{ flex: 1 }}
                value={form.perfil}
                onChange={(e) => setForm({ ...form, perfil: e.target.value })}
              >
                <option value="Comum">Perfil: Usuário Comum</option>
                <option value="Operador">Perfil: Operador</option>
              </select>

              <select
                className="select"
                style={{ flex: 1 }}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="Ativo">Status: Ativo</option>
                <option value="Inativo">Status: Inativo</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <input
                className="input"
                placeholder="Matrícula"
                value={form.matricula}
                onChange={(e) => setForm({ ...form, matricula: e.target.value })}
              />
              <input
                className="input"
                placeholder="E-mail"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <input
              className="input"
              type="password"
              placeholder={editingUser ? 'Nova senha (deixe vazio para manter)' : 'Senha (padrão: 1234 se vazio)'}
              value={form.senha}
              onChange={(e) => setForm({ ...form, senha: e.target.value })}
            />

            <div style={{ display: 'flex', gap: 10 }}>
              <input
                className="input"
                placeholder="Setor"
                value={form.setor}
                onChange={(e) => setForm({ ...form, setor: e.target.value })}
              />
              <input
                className="input"
                placeholder="Cargo"
                value={form.cargo}
                onChange={(e) => setForm({ ...form, cargo: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <input
                className="input"
                placeholder="Telefone / Ramal"
                value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })}
              />
              <input
                className="input"
                placeholder="Turno (ex: Comercial, Noturno)"
                value={form.turno}
                onChange={(e) => setForm({ ...form, turno: e.target.value })}
              />
            </div>

            <textarea
              className="textarea"
              rows="2"
              placeholder="Observações (ex: permissões especiais, local físico, etc.)"
              value={form.observacoes}
              onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
            />

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setModalOpen(false)
                  setEditingUser(null)
                }}
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                {editingUser ? 'Salvar Alterações' : 'Cadastrar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
