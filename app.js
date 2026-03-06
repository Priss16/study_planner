// DOM Elements
const taskListEl = document.getElementById('task-list');
const themeToggleBtn = document.getElementById('theme-toggle');
const addTaskBtn = document.querySelector('.tasks-section .btn-outline');

// AI Modal Elements
const aiModal = document.getElementById('ai-modal');
const openAiBtn = document.querySelector('.generate-btn');
const closeAiIcons = [document.getElementById('close-modal-icon'), document.getElementById('close-modal-btn')];
const confirmAiBtn = document.getElementById('confirm-ai-btn');
const aiPromptInput = document.getElementById('ai-prompt');

// Navigation Elements
const navItems = document.querySelectorAll('.nav-item[data-target]');
const views = document.querySelectorAll('.view-section');

// State
let tasks = [];

// Setup Navigation
function setupNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Remove active from all nav items
            navItems.forEach(n => n.classList.remove('active'));
            
            // Add active to clicked
            item.classList.add('active');
            
            // Hide all views
            views.forEach(v => {
                v.style.display = 'none';
                v.classList.remove('active');
            });
            
            // Show target view
            const targetId = item.getAttribute('data-target');
            const targetView = document.getElementById(targetId);
            if(targetView) {
                // If it's the dashboard it needs flex display, otherwise block is fine or flex
                if (targetId === 'dashboard-view') {
                    targetView.style.display = 'flex';
                } else {
                    targetView.style.display = 'block';
                }
                setTimeout(() => targetView.classList.add('active'), 10);
            }
        });
    });
}

// Setup Add Task Listener
if (addTaskBtn) {
    addTaskBtn.addEventListener('click', async () => {
        if (!window.db) return alert("Database not connected yet.");
        
        const newTask = {
            title: prompt("What task do you want to add?"),
            subject: prompt("What subject? (e.g. Biology, Math)"),
            time: prompt("What time? (e.g. 10:00 AM)"),
            tagClass: 'tag-bio', // default tag
            completed: false,
            createdAt: new Date()
        };

        if (newTask.title) {
            try {
                await window.addDoc(window.collection(window.db, 'tasks'), newTask);
            } catch (e) {
                console.error("Error adding document: ", e);
            }
        }
    });
}

// AI Modal Listeners
if (openAiBtn && aiModal) {
    openAiBtn.addEventListener('click', () => {
        aiModal.classList.add('active');
        aiPromptInput.focus();
    });

    closeAiIcons.forEach(btn => {
        if(btn) {
            btn.addEventListener('click', () => {
                aiModal.classList.remove('active');
            });
        }
    });

    // Close on outside click
    aiModal.addEventListener('click', (e) => {
        if (e.target === aiModal) aiModal.classList.remove('active');
    });

    confirmAiBtn.addEventListener('click', async () => {
        if (!window.db) return alert("Database not connected.");
        
        const prompt = aiPromptInput.value.trim();
        if(!prompt) return alert("Please enter exam details first!");

        // Visual feedback
        const originalText = confirmAiBtn.innerHTML;
        confirmAiBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generating...';
        confirmAiBtn.disabled = true;

        // Simulate AI Processing Time
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Create 2 fake generated tasks
        const generatedTasks = [
            {
                title: 'AI Scheduled: ' + (prompt.includes('Math') || prompt.includes('Calc') ? 'Calculus Review' : 'Focused Study Block'),
                subject: prompt.includes('Bio') ? 'Biology' : 'General',
                time: '08:00 AM',
                tagClass: 'tag-math',
                completed: false,
                createdAt: new Date()
            },
            {
                title: 'AI Scheduled: Practice Exam Questions',
                subject: 'Review',
                time: '04:00 PM',
                tagClass: 'tag-chem',
                completed: false,
                createdAt: new Date()
            }
        ];

        // Push to Firebase
        try {
            for (const t of generatedTasks) {
                await window.addDoc(window.collection(window.db, 'tasks'), t);
            }
        } catch (e) {
            console.error("Error adding AI docs:", e);
        }

        // Reset and close
        confirmAiBtn.innerHTML = originalText;
        confirmAiBtn.disabled = false;
        aiPromptInput.value = '';
        aiModal.classList.remove('active');
    });
}

// Initialize Firebase Listener (Real-time updates)
function setupRealtimeListener() {
    // We expect window.db and window.collection to be set by index.html script module
    if (!window.db) {
        console.error("Firebase not initialized yet. Make sure your config is correct.");
        // Fallback to mock data if Firebase fails (useful for UI development)
        tasks = [
            { id: 'mock1', title: 'Connecting to Database...', subject: 'System', tagClass: 'tag-math', time: '--:--', completed: false }
        ];
        renderTasks();
        return;
    }

    const tasksCol = window.collection(window.db, 'tasks');
    
    // Listen for real-time changes
    window.onSnapshot(tasksCol, (snapshot) => {
        tasks = [];
        snapshot.forEach((doc) => {
            tasks.push({ id: doc.id, ...doc.data() });
        });
        
        // Sort by time (simple locale string comparison for now)
        tasks.sort((a, b) => (a.time || "").localeCompare(b.time || ""));
        
        renderTasks();
        updateStats();
    }, (error) => {
         console.error("Error listening to Firestore: ", error);
         // Likely authentication or missing index/collection error, use mock data
         tasks = [
            { id: '1', title: 'Read Chapter 4 (Mock)', subject: 'Biology', tagClass: 'tag-bio', time: '09:00 AM', completed: false },
            { id: '2', title: 'Firebase Error: ' + error.message, subject: 'System', tagClass: 'tag-chem', time: 'Now', completed: true }
         ];
         renderTasks();
    });
}

// Render Tasks
function renderTasks() {
    taskListEl.innerHTML = ''; // Clear current tasks

    if (tasks.length === 0) {
        taskListEl.innerHTML = '<p style="text-align:center; color: var(--text-secondary); padding: 1rem;">No tasks yet! Add one.</p>';
        return;
    }

    tasks.forEach(task => {
        // Create task card container
        const card = document.createElement('div');
        card.className = `task-card ${task.completed ? 'completed' : ''}`;
        card.dataset.id = task.id;

        // Construct HTML content
        card.innerHTML = `
            <div class="task-time">${task.time || '--:--'}</div>
            <div class="task-content">
                <h4>${task.title}</h4>
                <p>
                    <span class="task-tag ${task.tagClass || 'tag-bio'}">${task.subject || 'General'}</span>
                    <span><i class="fa-regular fa-clock"></i> 45m</span>
                </p>
            </div>
            <div class="task-status">
                <i class="fa-solid fa-check"></i>
            </div>
        `;

        // Add click listener to toggle completion
        card.addEventListener('click', () => toggleTaskCompletion(task.id, task.completed));

        taskListEl.appendChild(card);
    });
}

// Toggle Task Status in Database
async function toggleTaskCompletion(id, currentStatus) {
    // If it's a mock ID, just toggle locally
    if (id.toString().startsWith('mock') || id.toString().length < 5) {
        const t = tasks.find(t => t.id === id);
        if(t) t.completed = !t.completed;
        renderTasks();
        return;
    }

    try {
        const taskRef = window.doc(window.db, 'tasks', id);
        await window.updateDoc(taskRef, {
            completed: !currentStatus
        });
    } catch (e) {
        console.error("Error updating document: ", e);
    }
}

// Update Dashboard Stats
function updateStats() {
    if (tasks.length === 0) return;

    const completedCount = tasks.filter(t => t.completed).length;
    const totalCount = tasks.length;
    const percentage = Math.round((completedCount / totalCount) * 100) || 0;
    
    // Find the Bullseye stat card and update it
    const statCards = document.querySelectorAll('.stat-info');
    statCards.forEach(info => {
        const titleElements = info.querySelectorAll('h3');
        if (titleElements.length > 0 && info.innerHTML.includes('Task Completion')) {
            titleElements[0].innerText = `${percentage}%`;
        }
    });
}

// Theme Toggle Functionality
function initTheme() {
    // Check local storage for saved theme preference, default to dark
    const savedTheme = localStorage.getItem('study-app-theme');
    const isLight = savedTheme === 'light';
    
    if (isLight) {
        document.body.setAttribute('data-theme', 'light');
        themeToggleBtn.innerHTML = '<i class="fa-regular fa-sun"></i>';
    }

    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.body.getAttribute('data-theme');
        if (currentTheme === 'light') {
            document.body.removeAttribute('data-theme');
            localStorage.setItem('study-app-theme', 'dark');
            themeToggleBtn.innerHTML = '<i class="fa-regular fa-moon"></i>';
        } else {
            document.body.setAttribute('data-theme', 'light');
            localStorage.setItem('study-app-theme', 'light');
            themeToggleBtn.innerHTML = '<i class="fa-regular fa-sun"></i>';
        }
    });
}

// Wait for module script to load Firebase, then init
window.addEventListener('load', () => {
    initTheme();
    setupNavigation();
    
    // Small delay to ensure module variables are attached to window
    setTimeout(() => {
        setupRealtimeListener();
    }, 100);
});
