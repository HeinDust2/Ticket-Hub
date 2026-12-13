import { useState } from 'react'
import { Ticket, Lock } from 'lucide-react'

export default function LoginPage({ onLoginSuccess }) {
  const [identifier, setIdentifier] = useState('')
  const [senha, setSenha] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const user = await window.api.login({ identifier, senha })
      onLoginSuccess(user)
    } catch (err) {
      setError(err?.message?.replace(/^Error:\s*Error invoking remote method '[^']+':\s*/, '') || 'Falha no login.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f172a',
        padding: 20
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: 390,
          maxWidth: '100%',
          background: '#ffffff',
          color: '#1e293b',
          borderRadius: 12,
          padding: 28,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          boxShadow: '0 12px 30px rgba(0, 0, 0, 0.25)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Ticket size={24} color="#2563eb" />
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>Ticket-Hub</h2>
        </div>

        <p style={{ fontSize: '0.88rem', color: '#64748b' }}>
          Entre com sua conta de <strong>Operador</strong> ou <strong>Usuário Comum</strong>.
        </p>

        <input
          className="input"
          placeholder="Nome, e-mail ou matrícula"
          required
          autoFocus
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />

        <input
          className="input"
          type="password"
          placeholder="Senha"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />

        {error && (
          <div
            style={{
              background: '#fee2e2',
              color: '#b91c1c',
              padding: '8px 12px',
              borderRadius: 8,
              fontSize: '0.84rem'
            }}
          >
            {error}
          </div>
        )}

        <button type="submit" className="btn-primary" disabled={loading} style={{ justifyContent: 'center' }}>
          <Lock size={15} /> {loading ? 'Entrando...' : 'Entrar'}
        </button>

        <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 4 }}>
          Operador inicial: <strong>Operador Padrão</strong> (ou <code>OP-001</code>) — Senha: <code>1234</code>
        </div>
      </form>
    </div>
  )
}
