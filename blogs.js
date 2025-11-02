// --- БАЗОВЫЕ НАСТРОЙКИ ---
const BLOGS_API_URL = 'https://localhost:44375/api/Blogs';
const CATEGORIES_API_URL = 'https://localhost:44375/api/Categories';
const BASE_URL = 'https://localhost:44375'; // Для картинок

// --- ЭЛЕМЕНТЫ ---
const blogList = document.getElementById('blog-list');
const createBlogSection = document.getElementById('create-blog-section');
const categoryCheckboxes = document.getElementById('category-checkboxes');
const createBlogForm = document.getElementById('create-blog-form');
const statusMessage = document.getElementById('status-message');
const logoutLink = document.getElementById('logout-link');

// --- ХЕЛПЕР: ПОЛУЧЕНИЕ ТОКЕНА ---
function getToken() {
    return localStorage.getItem('authToken');
}

// 1. (R) ЗАГРУЗКА ВСЕХ БЛОГОВ (GET)
// (Этот эндпоинт не требует авторизации)
async function loadBlogs() {
    blogList.innerHTML = 'Загрузка блогов...';
    try {
        const response = await fetch(BLOGS_API_URL);
        if (!response.ok) throw new Error('Не удалось загрузить блоги.');

        const blogs = await response.json();
        blogList.innerHTML = ''; // Очистка

        if (blogs.length === 0) {
            blogList.innerHTML = 'Блогов пока нет.';
            return;
        }

        blogs.forEach(blog => {
            const blogDiv = document.createElement('div');
            blogDiv.className = 'blog-item';
            
            // Убедимся, что URL картинки полный
            let imageUrl = blog.coverImageUrl;
            if (imageUrl && !imageUrl.startsWith('http')) {
                imageUrl = `${BASE_URL}/${imageUrl.replace(/\\/g, '/')}`;
            }

            // ⬇️ ИСПРАВЛЕНИЯ ЗДЕСЬ ⬇️
            blogDiv.innerHTML = `
                <img src="${imageUrl || 'placeholder.jpg'}" alt="${blog.title}">
                <div class="blog-item-content">
                    <h3>
                        <a href="blog-detail.html?id=${blog.id}">${blog.title}</a>
                    </h3>
                    <p>${blog.description.substring(0, 150)}...</p>
                    <small>Автор: ${blog.appUser.name} ${blog.appUser.surname} | Дата: ${new Date(blog.createdTime).toLocaleDateString()}</small>
                </div>
            `;
            // ⬆️ ИСПРАВЛЕНИЯ ЗДЕСЬ ⬆️

            blogList.appendChild(blogDiv);
        });

    } catch (error) {
        blogList.innerHTML = `<div class="error">${error.message}</div>`; // Исправлена опечатка "classclass"
    }
}

// 2. ЗАГРУЗКА КАТЕГОРИЙ ДЛЯ ФОРМЫ
// (Этот эндпоинт требует авторизации)
async function loadCategoriesForForm() {
    const token = getToken();
    if (!token) {
        categoryCheckboxes.innerHTML = 'Войдите в систему, чтобы выбрать категории.';
        return;
    }

    try {
        const response = await fetch(CATEGORIES_API_URL, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('Не удалось загрузить категории.');
        
        const categories = await response.json();
        categoryCheckboxes.innerHTML = ''; // Очистка

        categories.forEach(category => {
            const checkboxDiv = document.createElement('div');
            checkboxDiv.innerHTML = `
                <input type="checkbox" id="cat-${category.id}" name="CategoryIds" value="${category.id}">
                <label for="cat-${category.id}">${category.name}</label>
            `;
            categoryCheckboxes.appendChild(checkboxDiv);
        });

    } catch (error) {
        categoryCheckboxes.innerHTML = `<div class="error">${error.message}</div>`;
    }
}

// 3. (C) ОБРАБОТЧИК СОЗДАНИЯ БЛОГА (POST)
createBlogForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const token = getToken();
    if (!token) {
        statusMessage.textContent = 'Ошибка: Вы должны быть авторизованы для создания поста.';
        statusMessage.className = 'status-message error';
        return;
    }

    statusMessage.textContent = 'Публикация...';
    
    // Собираем FormData
    const formData = new FormData();
    formData.append('Title', document.getElementById('title').value);
    formData.append('Description', document.getElementById('description').value);
    
    // Добавляем файлы
    const coverFile = document.getElementById('coverImageFile').files[0];
    if (coverFile) {
        formData.append('CoverImageFile', coverFile);
    }
    const videoFile = document.getElementById('videoFile').files[0];
    if (videoFile) {
        formData.append('VideoFile', videoFile);
    }

    // Собираем ID категорий
    document.querySelectorAll('#category-checkboxes input[type="checkbox"]:checked')
        .forEach(checkbox => {
            formData.append('CategoryIds', checkbox.value);
        });

    try {
        const response = await fetch(BLOGS_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
                // 'Content-Type' не нужен, браузер сам установит 'multipart/form-data'
            },
            body: formData
        });

        if (response.ok) {
            statusMessage.textContent = 'Блог успешно создан!';
            statusMessage.className = 'status-message success';
            createBlogForm.reset();
            loadBlogs(); // Обновляем список блогов
        } else {
            const errorText = await response.text();
            throw new Error(`Ошибка ${response.status}: ${errorText}`);
        }

    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = 'status-message error';
    }
});

// 4. ПРОВЕРКА АВТОРИЗАЦИИ ПРИ ЗАГРУЗКЕ СТРАНИЦЫ
document.addEventListener('DOMContentLoaded', () => {
    const token = getToken();
    
    if (token) {
        // Пользователь вошел в систему
        createBlogSection.classList.remove('hidden'); // Показываем форму создания
        loadCategoriesForForm(); // Загружаем категории
    } else {
        // Пользователь не вошел
        createBlogSection.innerHTML = '<h2><a href="login.html">Войдите в систему</a>, чтобы создать блог.</h2>';
        createBlogSection.classList.remove('hidden');
    }

    // Загружаем блоги (они доступны всем)
    loadBlogs();
});

// 5. Выход (Log out)
logoutLink.addEventListener('click', (event) => {
    event.preventDefault();
    localStorage.removeItem('authToken'); // Очищаем токен
    
    // ⬇️ ИСПРАВЛЕНИЕ ЗДЕСЬ ⬇️
    window.location.href = 'login.html'; // Возвращаемся на страницу входа
});