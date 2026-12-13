const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')
const { app } = require('electron')

const userDataPath = app.getPath('userData')
if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true })
}

const dbPath = path.join(userDataPath, 'ticket-hub.db')
const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT,
    senha_hash TEXT,
    matricula TEXT,
    perfil TEXT NOT NULL DEFAULT 'Comum', -- 'Comum' | 'Operador'
    cargo TEXT,
    setor TEXT,
    telefone TEXT,
    turno TEXT,
    status TEXT DEFAULT 'Ativo', -- 'Ativo' | 'Inativo'
    observacoes TEXT,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS equipamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patrimonio TEXT UNIQUE NOT NULL,
    tipo TEXT NOT NULL,
    marca_modelo TEXT NOT NULL,
    numero_serie TEXT,
    status TEXT DEFAULT 'Ativo',
    responsavel TEXT,
    setor TEXT,
    especificacoes TEXT,
    data_aquisicao DATE,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS chamados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL,
    prioridade TEXT DEFAULT 'Média',
    status TEXT DEFAULT 'Aberto',
    solicitante TEXT NOT NULL,
    solicitante_id INTEGER,
    operador_id INTEGER,
    setor TEXT,
    tecnico_responsavel TEXT,
    equipamento_id INTEGER,
    solucao TEXT,
    aberto_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    fechado_em DATETIME,
    FOREIGN KEY (solicitante_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (operador_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (equipamento_id) REFERENCES equipamentos(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS chamado_interacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chamado_id INTEGER NOT NULL,
    autor TEXT NOT NULL,
    mensagem TEXT NOT NULL,
    data DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chamado_id) REFERENCES chamados(id) ON DELETE CASCADE
  );
`)

// Garante coluna senha_hash em bancos já criados anteriormente
const userColumns = db.prepare('PRAGMA table_info(usuarios)').all().map((c) => c.name)
if (!userColumns.includes('senha_hash')) {
  db.exec('ALTER TABLE usuarios ADD COLUMN senha_hash TEXT')
}

module.exports = db
