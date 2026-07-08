const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('./database');
const { SECRET } = require('./middlewares');
const apiRoutes = require('./routes');

const app = express();
app.use(express.json());
app.use(cors());

// Rota de Registro Inicial (para setup/testes)
app.post('/api/registrar', (req, res) => {
    const { nome, email, senha, perfil } = req.body;
    bcrypt.hash(senha, 10, (err, hash) => {
        db.run('INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)', [nome, email, hash, perfil], function(err) {
            if (err) return res.status(400).json({ error: "Erro ao registrar usuário" });
            res.json({ id: this.lastID, mensagem: "Usuário registrado com sucesso" });
        });
    });
});

// Autenticação (Login)
app.post('/api/login', (req, res) => {
    const { email, senha } = req.body;
    db.get('SELECT * FROM usuarios WHERE email = ?', [email], (err, user) => {
        if (err || !user) return res.status(401).json({ error: "Credenciais inválidas" });
        
        bcrypt.compare(senha, user.senha, (err, match) => {
            if (!match) return res.status(401).json({ error: "Credenciais inválidas" });
            
            const token = jwt.sign({ id: user.id, perfil: user.perfil, nome: user.nome }, SECRET, { expiresIn: '12h' });
            res.json({ token, perfil: user.perfil, nome: user.nome });
        });
    });
});

// Monta o restante das rotas de Produtos e Movimentações
app.use('/api', apiRoutes);

app.listen(3000, () => {
    console.log("Servidor rodando na porta 3000");
});
