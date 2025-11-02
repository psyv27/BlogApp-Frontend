// --- БАЗОВЫЕ НАСТРОЙКИ ---
const API_URL = '/api/Categories';
// URL нужен для корректного отображения картинок
const BASE_URL = ''; 

// --- ЭЛЕМЕНТЫ СТРАНИЦЫ ---
const categoryList = document.getElementById('category-list');
const statusMessage = document.getElementById('status-message');

// Форма создания
const createForm = document.getElementById('create-form');
const createName = document.getElementById('create-name');
const createLogo = document.getElementById('create-logo');

// Форма обновления
const updateSection = document.getElementById('update-section');
const updateForm = document.getElementById('update-form');
const updateId = document.getElementById('update-id');
const updateName = document.getElementById('update-name');
const updateLogo = document.getElementById('update-logo');
const cancelUpdateButton = document.getElementById('cancel-update');

// --- ХЕЛПЕР: ПОЛУЧЕНИЕ ТОКЕНА ---
function getToken() {
    return localStorage.getItem('authToken');
}

// 1. (R) ЗАГРУЗКА ВСЕХ КАТЕГОРИЙ (GET)
async function loadCategories() {
    const token = getToken();
    if (!token) {
        statusMessage.textContent = 'Ошибка: Вы не авторизованы. Войдите в систему.';
        statusMessage.className = 'status-message error';
        return;
    }

    // Очищаем список перед загрузкой
    categoryList.innerHTML = 'Загрузка...';

    try {
        const response = await fetch(API_URL, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}: Не удалось загрузить категории.`);
        }

        const categories = await response.json();
        categoryList.innerHTML = ''; // Очищаем "Загрузка..."

        if (categories.length === 0) {
            categoryList.innerHTML = 'Категорий пока нет.';
            return;
        }

        // Рендерим каждую категорию
        categories.forEach(category => {
            const item = document.createElement('div');
            item.className = 'category-item';
            
            // Формируем полный URL для картинки
            const logoUrl = category.logoUrl.startsWith('http') ? category.logoUrl : `${BASE_URL}/${category.logoUrl}`;

            item.innerHTML = `
                <h3>${category.name}</h3>
                <img src="${logoUrl}" alt="${category.name}">
                <div class="category-item-actions">
                    <button class="btn-edit" data-id="${category.id}" data-name="${category.name}">Изменить</button>
                    <button class="btn-delete" data-id="${category.id}">Удалить</button>
                </div>
            `;
            categoryList.appendChild(item);
        });

        // Назначаем обработчики на НОВЫЕ кнопки
        document.querySelectorAll('.btn-edit').forEach(btn => btn.addEventListener('click', showUpdateForm));
        document.querySelectorAll('.btn-delete').forEach(btn => btn.addEventListener('click', handleDelete));

    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = 'status-message error';
    }
}

// 2. (C) ОБРАБОТЧИК СОЗДАНИЯ (POST)
createForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const token = getToken();

    // 1. Собираем FormData
    const formData = new FormData();
    formData.append('Name', createName.value);
    formData.append('Logo', createLogo.files[0]);

    statusMessage.textContent = 'Создание...';

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                // НЕ УКАЗЫВАЙТЕ 'Content-Type' при работе с FormData,
                // браузер сделает это сам (multipart/form-data)
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if (response.ok) { // 204 NoContent
            statusMessage.textContent = 'Категория успешно создана!';
            statusMessage.className = 'status-message success';
            createForm.reset(); // Очищаем форму
            loadCategories(); // Обновляем список
        } else {
            throw new Error(`Ошибка ${response.status}: Не удалось создать категорию.`);
        }

    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = 'status-message error';
    }
});

// 3. (D) ОБРАБОТЧИК УДАЛЕНИЯ (DELETE)
async function handleDelete(event) {
    const id = event.target.dataset.id;
    const token = getToken();

    if (!confirm(`Вы уверены, что хотите удалить категорию с ID ${id}?`)) {
        return;
    }

    statusMessage.textContent = 'Удаление...';

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) { // 204 NoContent
            statusMessage.textContent = 'Категория удалена.';
            statusMessage.className = 'status-message success';
            loadCategories(); // Обновляем список
        } else {
            throw new Error(`Ошибка ${response.status}: Не удалось удалить категорию.`);
        }
    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = 'status-message error';
    }
}

// 4. (U) ПОКАЗ ФОРМЫ ОБНОВЛЕНИЯ
function showUpdateForm(event) {
    const id = event.target.dataset.id;
    const name = event.target.dataset.name;

    // Заполняем форму
    updateId.value = id;
    updateName.value = name;
    
    // Показываем секцию
    updateSection.classList.remove('hidden');
    // Прокручиваем к ней
    updateSection.scrollIntoView({ behavior: 'smooth' });
}

// 5. (U) ОБРАБОТЧИК ОБНОВЛЕНИЯ (PUT)
updateForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const token = getToken();
    const id = updateId.value;

    // Собираем FormData
    const formData = new FormData();
    formData.append('Name', updateName.value);
    
    // Добавляем файл, только если он выбран
    if (updateLogo.files.length > 0) {
        formData.append('Logo', updateLogo.files[0]);
    }

    statusMessage.textContent = 'Обновление...';

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if (response.ok) { // 204 NoContent
            statusMessage.textContent = 'Категория успешно обновлена!';
            statusMessage.className = 'status-message success';
            
            // Скрываем и очищаем форму
            updateForm.reset();
            updateSection.classList.add('hidden');
            
            loadCategories(); // Обновляем список
        } else {
            throw new Error(`Ошибка ${response.status}: Не удалось обновить категорию.`);
        }
    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = 'status-message error';
    }
});

// Кнопка отмены обновления
cancelUpdateButton.addEventListener('click', () => {
    updateForm.reset();
    updateSection.classList.add('hidden');
});

// --- ПЕРВИЧНАЯ ЗАГРУЗКА ---
// Загружаем категории, как только страница открылась
document.addEventListener('DOMContentLoaded', loadCategories);