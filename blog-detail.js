// --- БАЗОВЫЕ НАСТРОЙКИ ---
const BLOGS_API_URL = '/api/Blogs';
const BASE_URL = '';
// --- БАЗОВЫЕ НАСТРОЙКИ ---

// --- ЭЛЕМЕНТЫ ---
const blogPostContainer = document.getElementById('blog-post-container');
const commentFormSection = document.getElementById('comment-form-section');
const commentForm = document.getElementById('comment-form');
const statusMessage = document.getElementById('status-message');
const logoutLink = document.getElementById('logout-link');

let currentBlogId = null; // Мы сохраним ID блога здесь

// --- ХЕЛПЕР: ПОЛУЧЕНИЕ ТОКЕНА ---
function getToken() {
    return localStorage.getItem('authToken');
}

/**
 * Рендерит (отображает) HTML для одного комментария
 */
function renderComment(comment) {
    let mediaHtml = '';
    // Добавляем медиа, если оно есть
    if (comment.imageUrl) {
        const imageUrl = comment.imageUrl.startsWith('http') ? comment.imageUrl : `${BASE_URL}/${comment.imageUrl.replace(/\\/g, '/')}`;
        mediaHtml += `<div class="comment-media"><img src="${imageUrl}" alt="Comment Image"></div>`;
    }
    if (comment.videoUrl) {
        const videoUrl = comment.videoUrl.startsWith('http') ? comment.videoUrl : `${BASE_URL}/${comment.videoUrl.replace(/\\/g, '/')}`;
        mediaHtml += `<div class="comment-media"><video controls src="${videoUrl}"></video></div>`;
    }

    // Рекурсивно рендерим дочерние комментарии (ответы)
    let repliesHtml = '';
    if (comment.replies && comment.replies.length > 0) {
        repliesHtml = comment.replies.map(reply => renderComment(reply)).join('');
    }

    // ⬇️ ИСПРАВЛЕНИЕ ЗДЕСЬ: Добавлено ?. и проверка (??) ⬇️
    const authorName = `${comment.appUser?.name ?? 'Неизвестный'} ${comment.appUser?.surname ?? 'Автор'}`;

    return `
        <div class="comment-item">
            <span class="comment-author">${authorName}</span>
            <span class="comment-date">${new Date(comment.createdDate).toLocaleString()}</span>
            <div class="comment-text">${comment.text}</div>
            ${mediaHtml}
            <div class="comment-replies" style="padding-left: 20px;">
                ${repliesHtml}
            </div>
        </div>
    `;
}

/**
 * (R) ЗАГРУЗКА ДЕТАЛЕЙ БЛОГА И КОММЕНТАРИЕВ (GET)
 */
async function loadBlogDetails(id) {
    try {
        const response = await fetch(`${BLOGS_API_URL}/${id}`);
        if (!response.ok) {
            throw new Error(`Ошибка ${response.status}: Блог не найден.`);
        }
        
        const blog = await response.json();
        
        // --- Рендеринг Поста ---
        let mediaHtml = '';
        if (blog.coverImageUrl) {
            const imageUrl = blog.coverImageUrl.startsWith('http') ? blog.coverImageUrl : `${BASE_URL}/${blog.coverImageUrl.replace(/\\/g, '/')}`;
            mediaHtml += `<img src="${imageUrl}" alt="${blog.title}">`;
        }
        if (blog.videoUrl) {
            const videoUrl = blog.videoUrl.startsWith('http') ? blog.videoUrl : `${BASE_URL}/${blog.videoUrl.replace(/\\/g, '/')}`;
            mediaHtml += `<video controls src="${videoUrl}"></video>`;
        }

        // ⬇️ ИСПРАВЛЕНИЕ ЗДЕСЬ: Добавлено ?. и проверка (??) ⬇️
        const authorName = `${blog.appUser?.name ?? 'Неизвестный'} ${blog.appUser?.surname ?? 'Автор'}`;

        const blogHtml = `
            <div class="blog-post">
                <h1>${blog.title}</h1>
                <div class="blog-post-meta">
                    Автор: ${authorName} | 
                    Дата: ${new Date(blog.createdTime).toLocaleDateString()}
                </div>
                <div class="blog-post-media">${mediaHtml}</div>
                <div class="blog-post-description">
                    ${blog.description.replace(/\n/g, '<br>')}
                </div>
                <button id="delete-blog-btn" class="btn-delete hidden">Удалить этот блог</button>
            </div>
            
            <div class="comments-section">
                <h2>Комментарии (${blog.comments ? blog.comments.length : 0})</h2>
                ${(blog.comments && blog.comments.length > 0) ? blog.comments.map(renderComment).join('') : '<p>Комментариев пока нет.</p>'}
            </div>
        `;
        
        blogPostContainer.innerHTML = blogHtml;

        // (D) ПРОВЕРКА ДЛЯ КНОПКИ УДАЛЕНИЯ
        const token = getToken();
        if (token) {
            const deleteBtn = document.getElementById('delete-blog-btn');
            deleteBtn.classList.remove('hidden');
            deleteBtn.addEventListener('click', handleDeleteBlog);
        }

    } catch (error) {
        blogPostContainer.innerHTML = `<h2 class="error">${error.message}</h2>`;
    }
}

/**
 * (C) ОБРАБОТЧИК ОТПРАВКИ КОММЕНТАРИЯ (POST)
 */
commentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const token = getToken();
    
    if (!token) {
        statusMessage.textContent = 'Ошибка: Вы должны быть авторизованы.';
        statusMessage.className = 'status-message error';
        return;
    }

    statusMessage.textContent = 'Отправка комментария...';

    // Собираем FormData
    const formData = new FormData();
    formData.append('Text', document.getElementById('comment-text').value);
    
    const imageFile = document.getElementById('comment-image').files[0];
    if (imageFile) {
        formData.append('ImageFile', imageFile);
    }
    const videoFile = document.getElementById('comment-video').files[0];
    if (videoFile) {
        formData.append('VideoFile', videoFile);
    }

    try {
        const response = await fetch(`${BLOGS_API_URL}/Comment/${currentBlogId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });

        if (response.ok) { // 202 Accepted
            statusMessage.textContent = 'Комментарий успешно добавлен!';
            statusMessage.className = 'status-message success';
            commentForm.reset();
            loadBlogDetails(currentBlogId); // Перезагружаем блог, чтобы увидеть новый коммент
        } else {
            throw new Error(`Ошибка ${response.status}: Не удалось отправить комментарий.`);
        }
    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = 'status-message error';
    }
});

/**
 * (D) ОБРАБОТЧИК УДАЛЕНИЯ БЛОГА (DELETE)
 */
async function handleDeleteBlog() {
    const token = getToken();
    if (!confirm('Вы уверены, что хотите удалить этот блог? Это действие необратимо.')) {
        return;
    }

    statusMessage.textContent = 'Удаление...';
    
    try {
        const response = await fetch(`${BLOGS_API_URL}/${currentBlogId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) { // 202 Accepted
            alert('Блог успешно удален.');
            window.location.href = 'blogs.html'; // Возвращаемся на главный список
        } else {
            if (response.status === 403) throw new Error('Ошибка: У вас нет прав на удаление этого блога.');
            throw new Error(`Ошибка ${response.status}: Не удалось удалить блог.`);
        }
    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.className = 'status-message error';
    }
}

// --- ИНИЦИАЛИЗАЦИЯ СТРАНИЦЫ ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Получаем ID из URL
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    if (!id) {
        blogPostContainer.innerHTML = '<h2 class="error">Ошибка: ID блога не найден в URL.</h2>';
        return;
    }
    
    currentBlogId = id;
    loadBlogDetails(id); // Загружаем детали

    // 2. Проверяем авторизацию, чтобы показать/скрыть форму комментария
    if (getToken()) {
        commentFormSection.classList.remove('hidden');
    } else {
        commentFormSection.innerHTML = '<h2><a href="login.html">Войдите в систему</a>, чтобы оставить комментарий.</h2>';
        commentFormSection.classList.remove('hidden');
    }
});

// 3. Выход (Log out)
logoutLink.addEventListener('click', (event) => {
    event.preventDefault();
    localStorage.removeItem('authToken'); // Очищаем токен
    window.location.href = 'login.html'; // Возвращаемся на страницу входа
});