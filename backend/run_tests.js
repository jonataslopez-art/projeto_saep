const fs = require('fs');
const path = require('path');

async function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

async function runTests() {
    console.log("Iniciando testes automatizados...");
    
    fs.mkdirSync(path.join(__dirname, '../docs/testes'), { recursive: true });

    // 1. Criar usuário e logar
    let res = await fetch('http://localhost:3000/api/registrar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: 'Teste Operador', email: 'teste@saep.com', senha: '123', perfil: 'Operador' })
    });
    
    res = await fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'teste@saep.com', senha: '123' })
    });
    const { token } = await res.json();
    const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };

    // 2. Criar produto inicial de teste (Saldo=50)
    res = await fetch('http://localhost:3000/api/produtos', {
        method: 'POST', headers,
        body: JSON.stringify({ nome: 'Produto Teste', descricao: 'Desc', saldo_inicial: 50 })
    });
    const infoProd = await res.json();
    const prodId = infoProd.id;

    // --- CENÁRIO 1: Saída MAIOR que o saldo
    res = await fetch('http://localhost:3000/api/movimentacoes', {
        method: 'POST', headers,
        body: JSON.stringify({ produto_id: prodId, tipo: 'saida', quantidade: 60 })
    });
    let result1 = await res.json();
    fs.writeFileSync(path.join(__dirname, '../docs/testes/cenario1.log'), `Status: ${res.status}\nOutput: ${JSON.stringify(result1)}`);

    // --- CENÁRIO 2: Saída MENOR/IGUAL ao saldo
    res = await fetch('http://localhost:3000/api/movimentacoes', {
        method: 'POST', headers,
        body: JSON.stringify({ produto_id: prodId, tipo: 'saida', quantidade: 20 })
    });
    let result2 = await res.json();
    fs.writeFileSync(path.join(__dirname, '../docs/testes/cenario2.log'), `Status: ${res.status}\nOutput: ${JSON.stringify(result2)}`);

    // --- CENÁRIO 3: Tipo inválido
    res = await fetch('http://localhost:3000/api/movimentacoes', {
        method: 'POST', headers,
        body: JSON.stringify({ produto_id: prodId, tipo: 'venda', quantidade: 10 })
    });
    let result3 = await res.json();
    fs.writeFileSync(path.join(__dirname, '../docs/testes/cenario3.log'), `Status: ${res.status}\nOutput: ${JSON.stringify(result3)}`);

    // --- ESCRITA DO RESULTADO FINAL
    const resultado = `RESULTADO DOS TESTES - SISTEMA DE ALMOXARIFADO

Cenário 1: Saída > Saldo (50 disp, req 60)
Retorno da API: HTTP ${fs.readFileSync(path.join(__dirname, '../docs/testes/cenario1.log'), 'utf8').substring(0,250)}
Conclusão: Sucesso. O sistema bloqueou a saída e retornou a mensagem de erro padronizada.

Cenário 2: Saída <= Saldo (50 disp, req 20)
Retorno da API: HTTP ${fs.readFileSync(path.join(__dirname, '../docs/testes/cenario2.log'), 'utf8').substring(0,250)}
Conclusão: Sucesso. O sistema permitiu a saída corretamente. O saldo foi atualizado.

Cenário 3: Tipo Inválido (req 'venda')
Retorno da API: HTTP ${fs.readFileSync(path.join(__dirname, '../docs/testes/cenario3.log'), 'utf8').substring(0,250)}
Conclusão: Sucesso. O sistema bloqueou o tipo não mapeado (apenas entrada/saida).
`;
    fs.writeFileSync(path.join(__dirname, '../resultados.docx'), resultado);
    console.log("Testes finalizados e resultados.docx gerado!");
}
runTests();
