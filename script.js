// --- STATE MANAGEMENT ---
let students = JSON.parse(localStorage.getItem('students')) || [];
let myChart = null;

// --- DOM ELEMENTS ---
const themeToggle = document.getElementById('theme-toggle');
const navLinks = document.querySelectorAll('.nav-links li');
const sections = document.querySelectorAll('.page-section');
const studentTableBody = document.getElementById('student-list-body');
const searchInput = document.getElementById('global-search');
const totalStudentsEl = document.getElementById('total-students');
const avgMarksEl = document.getElementById('avg-marks');

// Modal Elements
const modal = document.getElementById('student-modal');
const openModalBtn = document.getElementById('open-modal-btn');
const closeBtn = document.querySelector('.close-btn');
const studentForm = document.getElementById('student-form');
const modalTitle = document.getElementById('modal-title');

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // Load preferred theme
    if(localStorage.getItem('theme') === 'dark') {
        document.body.classList.replace('light-mode', 'dark-mode');
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }
    renderStudents();
    updateDashboard();
});

// --- THEME TOGGLE ---
themeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.contains('dark-mode');
    if (isDark) {
        document.body.classList.replace('dark-mode', 'light-mode');
        themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
        localStorage.setItem('theme', 'light');
    } else {
        document.body.classList.replace('light-mode', 'dark-mode');
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
        localStorage.setItem('theme', 'dark');
    }
    if (myChart) myChart.update(); // Re-render chart for color changes
});

// --- NAVIGATION ---
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        
        const targetId = link.getAttribute('data-target');
        sections.forEach(sec => sec.classList.remove('active-section'));
        document.getElementById(targetId).classList.add('active-section');

        if(targetId === 'dashboard') updateDashboard();
    });
});

// --- CRUD OPERATIONS ---

// 1. Create / Update
studentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const idField = document.getElementById('student-id').value;
    const name = document.getElementById('name').value;
    const course = document.getElementById('course').value;
    const marks = parseInt(document.getElementById('marks').value);
    const status = document.getElementById('status').value;

    if (idField) {
        // Update existing
        const index = students.findIndex(s => s.id === idField);
        students[index] = { ...students[index], name, course, marks, status };
        showToast('Student updated successfully!');
    } else {
        // Create new
        const newStudent = {
            id: 'STU' + Date.now().toString().slice(-4), // Auto-generate ID
            name, course, marks, status
        };
        students.push(newStudent);
        showToast('Student added successfully!');
    }

    saveData();
    renderStudents();
    closeModal();
});

// 2. Read / Render
function renderStudents(filterText = '') {
    studentTableBody.innerHTML = '';
    
    const filteredStudents = students.filter(s => 
        s.name.toLowerCase().includes(filterText.toLowerCase()) || 
        s.id.toLowerCase().includes(filterText.toLowerCase())
    );

    filteredStudents.forEach(student => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${student.id}</strong></td>
            <td><div class="avatar">${student.name.charAt(0)}</div></td>
            <td>${student.name}</td>
            <td>${student.course}</td>
            <td>${student.marks}%</td>
            <td><span class="status-badge status-${student.status.toLowerCase()}">${student.status}</span></td>
            <td>
                <button class="btn btn-edit btn-sm" onclick="editStudent('${student.id}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn btn-danger btn-sm" onclick="deleteStudent('${student.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        studentTableBody.appendChild(tr);
    });
}

// 3. Edit
window.editStudent = (id) => {
    const student = students.find(s => s.id === id);
    if(student) {
        document.getElementById('student-id').value = student.id;
        document.getElementById('name').value = student.name;
        document.getElementById('course').value = student.course;
        document.getElementById('marks').value = student.marks;
        document.getElementById('status').value = student.status;
        modalTitle.textContent = 'Edit Student';
        modal.classList.add('show');
    }
};

// 4. Delete
window.deleteStudent = (id) => {
    if(confirm('Are you sure you want to delete this student?')) {
        students = students.filter(s => s.id !== id);
        saveData();
        renderStudents();
        updateDashboard();
        showToast('Student deleted!');
    }
};

// --- UTILITIES ---
function saveData() {
    localStorage.setItem('students', JSON.stringify(students));
}

// Search
searchInput.addEventListener('input', (e) => renderStudents(e.target.value));

// Modal Logic
openModalBtn.addEventListener('click', () => {
    studentForm.reset();
    document.getElementById('student-id').value = '';
    modalTitle.textContent = 'Add New Student';
    modal.classList.add('show');
});

closeBtn.addEventListener('click', closeModal);
window.addEventListener('click', (e) => { if(e.target === modal) closeModal(); });

function closeModal() { modal.classList.remove('show'); }

// Toast Notification
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// --- DASHBOARD & ANALYTICS ---
function updateDashboard() {
    // Update Stats
    totalStudentsEl.textContent = students.length;
    
    const totalMarks = students.reduce((acc, curr) => acc + curr.marks, 0);
    const avg = students.length > 0 ? (totalMarks / students.length).toFixed(1) : 0;
    avgMarksEl.textContent = `${avg}%`;

    // Prepare Chart Data (Students per course)
    const courseCount = {};
    students.forEach(s => {
        courseCount[s.course] = (courseCount[s.course] || 0) + 1;
    });

    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#f1f5f9' : '#333';

    const ctx = document.getElementById('courseChart').getContext('2d');
    
    if (myChart) myChart.destroy(); // Destroy previous instance

    myChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(courseCount),
            datasets: [{
                label: 'Students per Course',
                data: Object.values(courseCount),
                backgroundColor: ['#4f46e5', '#10b981', '#eab308', '#ef4444'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: textColor }
                }
            }
        }
    });
}