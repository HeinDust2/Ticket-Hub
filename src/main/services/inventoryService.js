const db = require('../database');

function listAssets({ search = '', status = '' } = {}) {
  let query = 'SELECT * FROM equipamentos WHERE 1=1';
  const params = [];

  if (search.trim()) {
    query += ' AND (patrimonio LIKE ? OR marca_modelo LIKE ? OR responsavel LIKE ? OR numero_serie LIKE ?)';
    const term = `%${search.trim()}%`;
    params.push(term, term, term, term);
  }

  if (status && status !== 'Todos') {
    query += ' AND status = ?';
    params.push(status);
  }

  query += ' ORDER BY id DESC';
  return db.prepare(query).all(...params);
}

function createAsset(asset) {
  const stmt = db.prepare(`
    INSERT INTO equipamentos (
      patrimonio, tipo, marca_modelo, numero_serie, status, responsavel, setor, especificacoes, data_aquisicao
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    asset.patrimonio.trim(),
    asset.tipo.trim(),
    asset.marca_modelo.trim(),
    asset.numero_serie?.trim() || null,
    asset.status || 'Ativo',
    asset.responsavel?.trim() || null,
    asset.setor?.trim() || null,
    asset.especificacoes?.trim() || null,
    asset.data_aquisicao || null
  );

  return db.prepare('SELECT * FROM equipamentos WHERE id = ?').get(result.lastInsertRowid);
}

function updateAssetStatus(id, status, responsavel = null, setor = null) {
  const stmt = db.prepare(`
    UPDATE equipamentos
    SET status = COALESCE(?, status),
        responsavel = COALESCE(?, responsavel),
        setor = COALESCE(?, setor)
    WHERE id = ?
  `);
  stmt.run(status, responsavel, setor, id);
  return db.prepare('SELECT * FROM equipamentos WHERE id = ?').get(id);
}

function getAssetHistory(assetId) {
  const asset = db.prepare('SELECT * FROM equipamentos WHERE id = ?').get(assetId);
  if (!asset) return null;

  const tickets = db.prepare(`
    SELECT * FROM chamados
    WHERE equipamento_id = ?
    ORDER BY id DESC
  `).all(assetId);

  return { asset, tickets };
}

module.exports = {
  listAssets,
  createAsset,
  updateAssetStatus,
  getAssetHistory
};
