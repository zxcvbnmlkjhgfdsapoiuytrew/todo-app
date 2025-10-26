const API_BASE_URL = 'http://localhost:8080/api/todos';

// DOM Elements
const todoForm = document.getElementById('todoForm');
const todosList = document.getElementById('todosList');
const searchInput = document.getElementById('search');
const statusFilter = document.getElementById('statusFilter');
const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const closeModal = document.querySelector('.close');

// Load todos when page loads
document.addEventListener('DOMContentLoaded', loadTodos);

// Event Listeners
todoForm.addEventListener('submit', addTodo);
editForm.addEventListener('submit', updateTodo);
searchInput.addEventListener('input', filterTodos);
statusFilter.addEventListener('change', filterTodos);
closeModal.addEventListener('click', () => editModal.style.display = 'none');

// Close modal when clicking outside
window.addEventListener('click', (event) => {
    if (event.target === editModal) {
        editModal.style.display = 'none';
    }
});

// Load all todos
async function loadTodos() {
    try {
        showLoading();
        const response = await fetch(API_BASE_URL);
        if (!response.ok) throw new Error('Failed to fetch todos');
        
        const todos = await response.json();
        displayTodos(todos);
    } catch (error) {
        showError('Error loading todos: ' + error.message);
    }
}

// Display todos in the UI
function displayTodos(todos) {
    if (todos.length === 0) {
        todosList.innerHTML = '<div class="loading">No todos found. Add your first todo!</div>';
        return;
    }

    todosList.innerHTML = todos.map(todo => `
        <div class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
            <div class="todo-header">
                <div class="todo-title">${escapeHtml(todo.title)}</div>
                <div class="todo-actions">
                    <button class="btn-edit" onclick="openEditModal(${todo.id})">Edit</button>
                    <button class="btn-delete" onclick="deleteTodo(${todo.id})">Delete</button>
                    <button class="btn-complete" onclick="toggleComplete(${todo.id}, ${!todo.completed})">
                        ${todo.completed ? 'Undo' : 'Complete'}
                    </button>
                </div>
            </div>
            <div class="todo-description">${escapeHtml(todo.description || 'No description')}</div>
            <div class="todo-meta">
                Created: ${formatDate(todo.createdAt)} | 
                Updated: ${formatDate(todo.updatedAt)} |
                Status: ${todo.completed ? '✅ Completed' : '⏳ Pending'}
            </div>
        </div>
    `).join('');
}

// Add new todo
async function addTodo(e) {
    e.preventDefault();
    
    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();

    if (!title) {
        alert('Please enter a title');
        return;
    }

    try {
        const response = await fetch(API_BASE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                description: description,
                completed: false
            })
        });

        if (!response.ok) throw new Error('Failed to create todo');

        // Clear form
        todoForm.reset();
        
        // Reload todos
        loadTodos();
        
    } catch (error) {
        showError('Error creating todo: ' + error.message);
    }
}

// Open edit modal
async function openEditModal(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`);
        if (!response.ok) throw new Error('Failed to fetch todo');
        
        const todo = await response.json();
        
        document.getElementById('editId').value = todo.id;
        document.getElementById('editTitle').value = todo.title;
        document.getElementById('editDescription').value = todo.description || '';
        document.getElementById('editCompleted').checked = todo.completed;
        
        editModal.style.display = 'block';
    } catch (error) {
        showError('Error loading todo: ' + error.message);
    }
}

// Update todo
async function updateTodo(e) {
    e.preventDefault();
    
    const id = document.getElementById('editId').value;
    const title = document.getElementById('editTitle').value.trim();
    const description = document.getElementById('editDescription').value.trim();
    const completed = document.getElementById('editCompleted').checked;

    if (!title) {
        alert('Please enter a title');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                description: description,
                completed: completed
            })
        });

        if (!response.ok) throw new Error('Failed to update todo');

        // Close modal and reload todos
        editModal.style.display = 'none';
        loadTodos();
        
    } catch (error) {
        showError('Error updating todo: ' + error.message);
    }
}

// Delete todo
async function deleteTodo(id) {
    if (!confirm('Are you sure you want to delete this todo?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Failed to delete todo');

        loadTodos();
        
    } catch (error) {
        showError('Error deleting todo: ' + error.message);
    }
}

// Toggle complete status
async function toggleComplete(id, completed) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`);
        if (!response.ok) throw new Error('Failed to fetch todo');
        
        const todo = await response.json();
        
        const updateResponse = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: todo.title,
                description: todo.description,
                completed: completed
            })
        });

        if (!updateResponse.ok) throw new Error('Failed to update todo');

        loadTodos();
        
    } catch (error) {
        showError('Error updating todo: ' + error.message);
    }
}

// Filter and search todos
async function filterTodos() {
    const searchTerm = searchInput.value.toLowerCase();
    const status = statusFilter.value;

    try {
        let todos = [];
        
        if (status === 'all') {
            const response = await fetch(API_BASE_URL);
            if (!response.ok) throw new Error('Failed to fetch todos');
            todos = await response.json();
        } else {
            const completed = status === 'completed';
            const response = await fetch(`${API_BASE_URL}/status/${completed}`);
            if (!response.ok) throw new Error('Failed to fetch todos');
            todos = await response.json();
        }

        // Apply search filter
        if (searchTerm) {
            todos = todos.filter(todo => 
                todo.title.toLowerCase().includes(searchTerm) ||
                (todo.description && todo.description.toLowerCase().includes(searchTerm))
            );
        }

        displayTodos(todos);
        
    } catch (error) {
        showError('Error filtering todos: ' + error.message);
    }
}

// Utility functions
function showLoading() {
    todosList.innerHTML = '<div class="loading">Loading todos...</div>';
}

function showError(message) {
    todosList.innerHTML = `<div class="error">${message}</div>`;
}

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleString();
}