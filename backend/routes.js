const express = require('express');
const db = require('./database');
const { authenticateToken, requireAdmin } = require('./middlewares');

const router = express.Router();

// ---------------- PRODUÇÕES ----------------

// Listar produtos (com paginação e filtros)
router.get('/produtos', authenticateToken, (req, res) => {
    let { page = 1, limit = 10, search = '' } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);
    const offset = (page - 1) * limit;

    let countQuery = "SELECT COUNT(*) as total FROM produtos WHERE nome LIKE ?";
    let selectQuery = "SELECT * FROM produtos WHERE nome LIKE ? LIMIT ? OFFSET ?";
    const searchParam = `%${search}%`;

    db.get(countQuery, [searchParam], (err, row) => {
        if (err) return res.status(500).json({ error: "Erro ao buscar dados." });
        const total = row.total;

        db.all(selectQuery, [searchParam, limit, offset], (err, rows) => {
            if (err) return res.status(500).json({ error: "Erro ao buscar dados." });
            res.json({
                data: rows,
                total,
                page,
                totalPages: Math.ceil(total / limit)
            });
        });
    });
});

// Adicionar produto (Operador e Admin podem)
router.post('/produtos', authenticateToken, (req, res) => {
    const { nome, descricao, saldo_inicial } = req.body;
    db.run('INSERT INTO produtos (nome, descricao, saldo_disponivel) VALUES (?, ?, ?)', 
        [nome, descricao, saldo_inicial || 0], function(err) {
        if (err) return res.status(400).json({ error: "Erro ao criar produto." });
        res.json({ id: this.lastID, mensagem: "Produto criado com sucesso." });
    });
});

// Deletar produto (REGRAS: Apenas Admin)
router.delete('/produtos/:id', authenticateToken, requireAdmin, (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM produtos WHERE id = ?', [id], function(err) {
        if (err) return res.status(400).json({ error: "Erro ao deletar produto." });
        res.json({ mensagem: "Produto deletado com sucesso." });
    });
});

// ---------------- MOVIMENTAÇÕES ----------------

// Listar Movimentações
router.get('/movimentacoes', authenticateToken, (req, res) => {
    // Filtro por data pode ser implementado nos query params
    const query = `
        SELECT m.*, p.nome as produto_nome, u.nome as usuario_nome 
        FROM movimentacoes m
        JOIN produtos p ON m.produto_id = p.id
        JOIN usuarios u ON m.usuario_id = u.id
        ORDER BY m.data_hora DESC
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: "Erro ao buscar movimentações." });
        res.json({ data: rows });
    });
});

// Registrar Movimentação (Saída ou Entrada)
router.post('/movimentacoes', authenticateToken, (req, res) => {
    const { produto_id, tipo, quantidade } = req.body;
    const usuario_id = req.user.id; 

    // Validação de negócio: Bloquear saída quando quantidade > saldo disponível
    db.get('SELECT saldo_disponivel FROM produtos WHERE id = ?', [produto_id], (err, maxProduto) => {
        if (err || !maxProduto) return res.status(404).json({ error: "Produto não encontrado." });

        if (tipo === 'saida') {
            if (quantidade > maxProduto.saldo_disponivel) {
                return res.status(400).json({ 
                    error: `Saída não permitida: estoque insuficiente. Disponível: ${maxProduto.saldo_disponivel}. Solicitado: ${quantidade}.` 
                });
            }
            
            // Registra saída normalmente e debita
            realizarMovimentacao();
        } else if (tipo === 'entrada') {
            realizarMovimentacao();
        } else {
            return res.status(400).json({ error: "Tipo de movimentação inválido." });
        }

        function realizarMovimentacao() {
            const variacao = tipo === 'entrada' ? quantidade : -quantidade;
            
            db.serialize(() => {
                db.run('BEGIN TRANSACTION;');
                
                db.run('UPDATE produtos SET saldo_disponivel = saldo_disponivel + ? WHERE id = ?', [variacao, produto_id], (err) => {
                    if (err) {
                        db.run('ROLLBACK;');
                        return res.status(500).json({ error: "Erro ao atualizar saldo." });
                    }
                });

                db.run('INSERT INTO movimentacoes (produto_id, usuario_id, tipo, quantidade, data_hora) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)', 
                    [produto_id, usuario_id, tipo, quantidade], function(err) {
                    
                    if (err) {
                        db.run('ROLLBACK;');
                        return res.status(500).json({ error: "Erro ao registrar movimentação." });
                    }
                    
                    db.run('COMMIT;');
                    res.json({ mensagem: "Movimentação registrada com sucesso." });
                });
            });
        }
    });
});

module.exports = router;
