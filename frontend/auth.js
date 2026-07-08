document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const senha = document.getElementById('senha').value;
    const errorMsg = document.getElementById('loginError');

    try {
        const response = await fetch('http://localhost:3000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, senha })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            errorMsg.innerText = data.error || "Erro no login.";
            return;
        }

        // Sucesso
        localStorage.setItem('token', data.token);
        localStorage.setItem('perfil', data.perfil);
        localStorage.setItem('nome', data.nome);
        window.location.href = 'dashboard.html';

    } catch (err) {
        errorMsg.innerText = "Erro ao conectar com servidor.";
    }
});
