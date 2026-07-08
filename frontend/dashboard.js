const API_URL = 'http://localhost:3000/api';
let currentPage = 1;

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('userName').innerText = localStorage.getItem('nome');
    document.getElementById('userProfile').innerText = localStorage.getItem('perfil');

    loadProdutos();
});

// Setup de Headers
function getHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
    };
}

// Utilitário p/ Debounce na pesquisa
function debounce(func, wait) {
    let timeout;
    return function() {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(), wait);
    };
}

async function loadProdutos() {
    const search = document.getElementById('searchInput').value;
    try {
        const res = await fetch(`${API_URL}/produtos?page=${currentPage}&search=${search}`, { headers: getHeaders() });
        const json = await res.json();
        
        if (res.status === 401 || res.status === 403) {
            logout();
            return;
        }

        renderTabela(json.data);
        renderPaginacao(json.page, json.totalPages);
    } catch (e) {
        console.error("Erro ao carregar", e);
    }
}

function renderTabela(produtos) {
    const tbody = document.getElementById('tabelaProdutos');
    const isAdmin = localStorage.getItem('perfil') === 'Administrador';
    
    tbody.innerHTML = '';
    produtos.forEach(p => {
        const statusClass = p.saldo_disponivel > 10 ? 'status-ok' : 'status-low';
        const statusText = p.saldo_disponivel > 10 ? 'Normal' : 'Baixo';
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${p.id}</td>
            <td><strong>${p.nome}</strong></td>
            <td>${p.descricao || '--'}</td>
            <td>${p.saldo_disponivel}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td class="actions">
                <button onclick="openMovModal(${p.id})">Movimentar</button>
                ${isAdmin ? `<button class="btn-danger" onclick="deletarProduto(${p.id})">Excluir</button>` : ''}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function renderPaginacao(current, total) {
    const pag = document.getElementById('pagination');
    pag.innerHTML = `Página ${current} de ${total} | `;
    
    if (current > 1) {
        pag.innerHTML += `<button onclick="mudarPagina(${current - 1})" class="btn-outline">Anterior</button> `;
    }
    if (current < total) {
        pag.innerHTML += `<button onclick="mudarPagina(${current + 1})" class="btn-outline">Próxima</button>`;
    }
}

function mudarPagina(novaPag) {
    currentPage = novaPag;
    loadProdutos();
}

// ---------------- ADICIONAR PRODUTO ----------------
document.getElementById('formProduto').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = document.getElementById('prodNome').value;
    const descricao = document.getElementById('prodDesc').value;

    await fetch(`${API_URL}/produtos`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ nome, descricao })
    });
    
    closeModal('modalProduto');
    loadProdutos();
});

// ---------------- DELETAR (Só admin) ----------------
async function deletarProduto(id) {
    if (!confirm("Tem certeza que deseja remover este produto?")) return;
    
    const res = await fetch(`${API_URL}/produtos/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
    });

    const data = await res.json();
    if (!res.ok) alert(data.error);
    else loadProdutos();
}

// ---------------- MOVIMENTAÇÃO ----------------
function openMovModal(id) {
    document.getElementById('movProdId').value = id;
    document.getElementById('movQtd').value = '';
    document.getElementById('movError').innerText = '';
    openModal('modalMov');
}

document.getElementById('formMov').addEventListener('submit', async (e) => {
    e.preventDefault();
    const produto_id = document.getElementById('movProdId').value;
    const tipo = document.getElementById('movTipo').value;
    const quantidade = parseInt(document.getElementById('movQtd').value, 10);
    const errorMsg = document.getElementById('movError');

    const res = await fetch(`${API_URL}/movimentacoes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ produto_id, tipo, quantidade })
    });

    const data = await res.json();
    
    if (!res.ok) {
        errorMsg.innerText = data.error;
    } else {
        closeModal('modalMov');
        loadProdutos();
        alert(data.mensagem); // Ou toast notification
    }
});

// ---------------- MODAIS & AUTENTICAÇÃO ----------------
function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
function logout() {
    localStorage.clear();
    window.location.href = 'index.html';
}
