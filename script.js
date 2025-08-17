// Task Management Application
class TaskManager {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.currentSort = 'dueDate';
        this.editingTaskId = null;
        
        this.initializeEventListeners();
        this.renderTasks();
        this.updateStats();
        this.setDefaultDueDate();
    }

    initializeEventListeners() {
        // Add task button
        document.getElementById('addTask').addEventListener('click', () => this.addTask());
        
        // Enter key in task input
        document.getElementById('taskInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });

        // Sort dropdown
        document.getElementById('sortBy').addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.renderTasks();
        });

        // Bulk actions
        document.getElementById('clearCompleted').addEventListener('click', () => this.clearCompletedTasks());
        document.getElementById('exportTasks').addEventListener('click', () => this.exportTasks());
        document.getElementById('importTasks').addEventListener('click', () => this.triggerImport());
        document.getElementById('importFile').addEventListener('change', (e) => this.importTasks(e));

        // Modal events
        document.querySelector('.close').addEventListener('click', () => this.closeModal());
        document.getElementById('saveEdit').addEventListener('click', () => this.saveEdit());
        document.getElementById('cancelEdit').addEventListener('click', () => this.closeModal());
        
        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal();
            }
        });
    }

    setDefaultDueDate() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('dueDate').value = tomorrow.toISOString().split('T')[0];
    }

    addTask() {
        const taskInput = document.getElementById('taskInput');
        const dueDate = document.getElementById('dueDate');
        const priority = document.getElementById('priority');

        const text = taskInput.value.trim();
        if (!text) {
            this.showToast('Please write something to do', 'error');
            return;
        }

        const task = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString(),
            dueDate: dueDate.value,
            priority: priority.value
        };

        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        
        // Reset form
        taskInput.value = '';
        this.setDefaultDueDate();
        priority.value = 'medium';
        
        this.showToast('Task added!', 'success');
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
        }
    }

    deleteTask(id) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showToast('Task deleted!', 'success');
        }
    }

    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            this.editingTaskId = id;
            document.getElementById('editTaskInput').value = task.text;
            document.getElementById('editDueDate').value = task.dueDate;
            document.getElementById('editPriority').value = task.priority;
            document.getElementById('editModal').style.display = 'block';
        }
    }

    saveEdit() {
        if (!this.editingTaskId) return;

        const task = this.tasks.find(t => t.id === this.editingTaskId);
        if (task) {
            const newText = document.getElementById('editTaskInput').value.trim();
            if (!newText) {
                this.showToast('Task description cannot be empty', 'error');
                return;
            }

            task.text = newText;
            task.dueDate = document.getElementById('editDueDate').value;
            task.priority = document.getElementById('editPriority').value;
            task.updatedAt = new Date().toISOString();

            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.closeModal();
            this.showToast('Task updated!', 'success');
        }
    }

    closeModal() {
        document.getElementById('editModal').style.display = 'none';
        this.editingTaskId = null;
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.renderTasks();
    }

    getFilteredTasks() {
        let filteredTasks = [...this.tasks];

        // Apply filter
        switch (this.currentFilter) {
            case 'pending':
                filteredTasks = filteredTasks.filter(t => !t.completed);
                break;
            case 'completed':
                filteredTasks = filteredTasks.filter(t => t.completed);
                break;
            case 'overdue':
                filteredTasks = filteredTasks.filter(t => {
                    if (t.completed) return false;
                    const dueDate = new Date(t.dueDate);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    return dueDate < today;
                });
                break;
        }

        // Apply sorting
        filteredTasks.sort((a, b) => {
            switch (this.currentSort) {
                case 'dueDate':
                    return new Date(a.dueDate) - new Date(b.dueDate);
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                case 'created':
                    return new Date(b.createdAt) - new Date(a.createdAt);
                case 'alphabetical':
                    return a.text.localeCompare(b.text);
                default:
                    return 0;
            }
        });

        return filteredTasks;
    }

    renderTasks() {
        const tasksList = document.getElementById('tasksList');
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            tasksList.innerHTML = this.getEmptyStateHTML();
            return;
        }

        tasksList.innerHTML = filteredTasks.map(task => this.getTaskHTML(task)).join('');
        
        // Add event listeners to new task elements
        filteredTasks.forEach(task => {
            const checkbox = document.getElementById(`checkbox-${task.id}`);
            const editBtn = document.getElementById(`edit-${task.id}`);
            const deleteBtn = document.getElementById(`delete-${task.id}`);

            if (checkbox) {
                checkbox.addEventListener('change', () => this.toggleTask(task.id));
            }
            if (editBtn) {
                editBtn.addEventListener('click', () => this.editTask(task.id));
            }
            if (deleteBtn) {
                deleteBtn.addEventListener('click', () => this.deleteTask(task.id));
            }
        });
    }

    getTaskHTML(task) {
        const isOverdue = !task.completed && new Date(task.dueDate) < new Date();
        const dueDate = new Date(task.dueDate).toLocaleDateString();
        const createdDate = new Date(task.createdAt).toLocaleDateString();
        
        return `
            <div class="task-item ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}" id="task-${task.id}">
                <input type="checkbox" class="task-checkbox" id="checkbox-${task.id}" ${task.completed ? 'checked' : ''}>
                <div class="task-content">
                    <div class="task-text">${this.escapeHtml(task.text)}</div>
                    <div class="task-meta">
                        <span><i class="fas fa-calendar"></i> Due: ${dueDate}</span>
                        <span><i class="fas fa-clock"></i> Created: ${createdDate}</span>
                        <span class="task-priority priority-${task.priority}">${task.priority}</span>
                        ${isOverdue && !task.completed ? '<span style="color: #e74c3c;"><i class="fas fa-exclamation"></i> Late</span>' : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="edit-btn" id="edit-${task.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="delete-btn" id="delete-${task.id}">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `;
    }

    getEmptyStateHTML() {
        const filterText = this.currentFilter === 'all' ? 'tasks' : this.currentFilter;
        return `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <h3>No ${filterText} found</h3>
                <p>${this.currentFilter === 'all' ? 'Start by adding your first task above!' : 'Try changing the filter or add new tasks.'}</p>
            </div>
        `;
    }

    updateStats() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.completed).length;
        const pendingTasks = totalTasks - completedTasks;
        const overdueTasks = this.tasks.filter(t => {
            if (t.completed) return false;
            const dueDate = new Date(t.dueDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return dueDate < today;
        }).length;
        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        document.getElementById('pendingCount').textContent = pendingTasks;
        document.getElementById('completedCount').textContent = completedTasks;
        document.getElementById('overdueCount').textContent = overdueTasks;
        document.getElementById('completionRate').textContent = `${completionRate}%`;
    }

    clearCompletedTasks() {
        const completedCount = this.tasks.filter(t => t.completed).length;
        if (completedCount === 0) {
            this.showToast('No completed tasks to clear', 'warning');
            return;
        }

        if (confirm(`Are you sure you want to delete ${completedCount} completed task(s)?`)) {
            this.tasks = this.tasks.filter(t => !t.completed);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showToast(`${completedCount} completed task(s) cleared!`, 'success');
        }
    }

    exportTasks() {
        const dataStr = JSON.stringify(this.tasks, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        this.showToast('Tasks exported!', 'success');
    }

    triggerImport() {
        document.getElementById('importFile').click();
    }

    importTasks(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedTasks = JSON.parse(e.target.result);
                if (Array.isArray(importedTasks)) {
                    // Merge with existing tasks, avoiding duplicates
                    const existingIds = new Set(this.tasks.map(t => t.id));
                    const newTasks = importedTasks.filter(t => !existingIds.has(t.id));
                    
                    if (newTasks.length === 0) {
                        this.showToast('No new tasks to import', 'warning');
                        return;
                    }

                    this.tasks.push(...newTasks);
                    this.saveTasks();
                    this.renderTasks();
                    this.updateStats();
                    this.showToast(`${newTasks.length} task(s) imported!`, 'success');
                } else {
                    throw new Error('Invalid file format');
                }
            } catch (error) {
                this.showToast('Error importing tasks. Please check the file format.', 'error');
            }
        };
        reader.readAsText(file);
        
        // Reset file input
        event.target.value = '';
    }

    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TaskManager();
});

// Add some sample tasks for demonstration
function addSampleTasks() {
    const sampleTasks = [
        {
            id: Date.now() - 3,
            text: "Finish project proposal",
            completed: false,
            createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
            dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
            priority: "high"
        },
        {
            id: Date.now() - 2,
            text: "Review team performance",
            completed: true,
            createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
            completedAt: new Date(Date.now() - 86400000).toISOString(),
            dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
            priority: "medium"
        },
        {
            id: Date.now() - 1,
            text: "Schedule client meeting",
            completed: false,
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
            priority: "low"
        }
    ];

    // Only add sample tasks if no tasks exist
    if (!localStorage.getItem('tasks')) {
        localStorage.setItem('tasks', JSON.stringify(sampleTasks));
        location.reload(); // Reload to show sample tasks
    }
}

// Add sample tasks on first visit
addSampleTasks();
