const jwt = require('jsonwebtoken');

const SECRET = "SAEP_SECRET_KEY";

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) return res.status(401).json({ error: "Acesso negado. Token não fornecido." });

    jwt.verify(token, SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "Token inválido." });
        req.user = user;
        next();
    });
};

const requireAdmin = (req, res, next) => {
    if (req.user.perfil !== 'Administrador') {
        return res.status(403).json({ error: "Acesso restrito para Administradores." });
    }
    next();
};

module.exports = { authenticateToken, requireAdmin, SECRET };
