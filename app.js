// Базовый URL вашего API аутентификации
const API_URL = '/api/Auth';

// --- Элементы для Регистрации ---
const registerForm = document.getElementById('register-form');
const registerMessage = document.getElementById('register-message');

// --- Элементы для Входа (Login) ---
const loginForm = document.getElementById('login-form');
const loginMessage = document.getElementById('login-message');

// 1. ОБРАБОТЧИК РЕГИСТРАЦИИ
registerForm.addEventListener('submit', async (event) => {
    event.preventDefault(); // Отменяем стандартную отправку
    
    // Получаем значения
    const name = document.getElementById('reg-name').value;
    const surname = document.getElementById('reg-surname').value;
    const userName = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;

    // Простая проверка на стороне клиента
    if (password !== confirmPassword) {
        registerMessage.textContent = 'Ошибка: Пароли не совпадают!';
        registerMessage.className = 'status-message error';
        return;
    }

    // Создаем объект DTO (данные)
    const registerDto = {
        name,
        surname,
        userName,
        email,
        password,
        confirmPassword
    };

    registerMessage.textContent = 'Регистрация...';
    registerMessage.className = 'status-message';

    try {
        const response = await fetch(API_URL + '/Register', {
            method: 'POST',
            headers: {
                // ВАЖНО: Указываем, что отправляем JSON
                'Content-Type': 'application/json' 
            },
            // ВАЖНО: Преобразуем объект в JSON-строку
            body: JSON.stringify(registerDto)
        });

        if (response.ok) { // response.status === 204 (NoContent)
            registerMessage.textContent = 'Регистрация прошла успешно!';
            registerMessage.className = 'status-message success';
            registerForm.reset();
        } else {
            // Пытаемся прочитать ошибку (например, "UserExistException")
            const errorData = await response.json(); 
            registerMessage.textContent = `Ошибка: ${errorData.message || 'Неизвестная ошибка'}`;
            registerMessage.className = 'status-message error';
        }

    } catch (error) {
        registerMessage.textContent = 'Ошибка сети или API недоступен.';
        registerMessage.className = 'status-message error';
    }
});


// 2. ОБРАБОТЧИК ВХОДА (LOGIN)
loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    
    const userName = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    const loginDto = {
        userName,
        password
    };

    loginMessage.textContent = 'Вход...';
    loginMessage.className = 'status-message';

    try {
        const response = await fetch(API_URL + '/Login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginDto)
        });

     if (response.ok) { // response.status === 200
            const tokenData = await response.json(); 
            
            // 1. Сохраняем токен (это у вас уже есть)
            localStorage.setItem('authToken', tokenData.token);

            // 2. ⬇️ ДОБАВЬТЕ ЭТУ СТРОКУ ⬇️
            // Перенаправляем пользователя на страницу категорий
            window.location.href = 'blogs.html'; 

          

        } else {
            // Ошибка 404 (UserNotFound) или 400 (LoginFailed)
            loginMessage.textContent = 'Ошибка: Неверное имя пользователя или пароль.';
            loginMessage.className = 'status-message error';
        }

    } catch (error) {
        loginMessage.textContent = 'Ошибка сети или API недоступен.';
        loginMessage.className = 'status-message error';
    }
});