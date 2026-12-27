const submitBtn = document.getElementById('auth-btn');
const togglePass = document.getElementById('toggle-password');
const inputPass = document.getElementById('input-password');
const inputLogin = document.getElementById('input-login');

submitBtn?.addEventListener('click', (event) => {
    event.preventDefault();

    const loginValue = inputLogin.value.trim();
    const passValue = inputPass.value.trim();

    if(!loginValue || !passValue) {
        alert('Введите все поля');
        return;
    }
    window.location.href = 'index.html';
});

togglePass?.addEventListener('click', () => {
    const isHidden = inputPass.type === 'password';
    inputPass.type = isHidden ? 'text' : 'password';
    togglePass.textContent = isHidden ? 'Скрыть пароль' : 'Показать пароль';
    inputPass.focus();
});

