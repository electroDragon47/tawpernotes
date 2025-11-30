/* script.js */

// --- 1. FIREBASE IMPORTS ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } 
from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// --- 2. FIREBASE CONFIGURATION (PASTE YOURS HERE) ---
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAdPEWM1oNI79iqC68B_cNpntfhBw4UPgc",
  authDomain: "tawpernotes.firebaseapp.com",
  projectId: "tawpernotes",
  storageBucket: "tawpernotes.firebasestorage.app",
  messagingSenderId: "355926605206",
  appId: "1:355926605206:web:f19a35642a8c762032f1b7",
  measurementId: "G-NNX0X5H27W"
};
// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// --- 3. DOM ELEMENTS ---
const screens = {
    login: document.getElementById('loginScreen'),
    app: document.getElementById('appContent'),
    footer: document.getElementById('appFooter')
};

const authUI = {
    loginBtn: document.getElementById('googleLoginBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    userAvatar: document.getElementById('userAvatar'),
    errorMsg: document.getElementById('loginError')
};

// --- 4. AUTH STATE OBSERVER ---
// This listens for login/logout events automatically
onAuthStateChanged(auth, (user) => {
    if (user) {
        // User is signed in.
        showApp(user);
    } else {
        // User is signed out.
        showLogin();
    }
});

// --- 5. AUTH FUNCTIONS ---

// Login
authUI.loginBtn.addEventListener('click', async () => {
    try {
        await signInWithPopup(auth, provider);
        // onAuthStateChanged will handle the redirect
    } catch (error) {
        console.error(error);
        authUI.errorMsg.textContent = "Login Failed. Try again.";
    }
});

// Logout
authUI.logoutBtn.addEventListener('click', async () => {
    try {
        await signOut(auth);
        // onAuthStateChanged will handle the redirect
    } catch (error) {
        console.error(error);
    }
});

function showApp(user) {
    screens.login.classList.add('hidden');
    screens.app.classList.remove('hidden');
    screens.footer.classList.remove('hidden');
    
    // Set Profile Pic
    authUI.userAvatar.src = user.photoURL || 'https://via.placeholder.com/36';
    
    // Initialize the main app content
    initContent(); 
}

function showLogin() {
    screens.app.classList.add('hidden');
    screens.footer.classList.add('hidden');
    screens.login.classList.remove('hidden');
    authUI.errorMsg.textContent = "";
}


// ==========================================
//  EXISTING APP LOGIC (Copied & Wrapped)
// ==========================================

let subjectsList = null; 
let currentSubjectData = null;
let currentFolder = '';

const state = {
    view: 'home', 
    currentSubjectKey: null,
    currentListType: null
};

const ui = {
    grid: document.getElementById('gridContainer'),
    viewer: document.getElementById('noteViewer'),
    title: document.getElementById('pageTitle'),
    backBtn: document.getElementById('backBtn'),
    progress: document.getElementById('progressFill'),
    breadcrumbs: document.getElementById('breadcrumbs'),
    noteTitle: document.getElementById('noteTitle'),
    noteBody: document.getElementById('noteBody'),
    closeViewerBtn: document.getElementById('closeViewerBtn'),
    themeBtn: document.getElementById('themeToggle'),
    sunIcon: document.querySelector('.icon-sun'),
    moonIcon: document.querySelector('.icon-moon')
};

// Called ONLY after login
async function initContent() {
    initTheme();
    try {
        const res = await fetch('./subjects.json');
        if(!res.ok) throw new Error("Could not find subjects.json");
        subjectsList = await res.json();
        renderHome();
    } catch (e) {
        console.error(e);
        ui.grid.innerHTML = `<p>Error loading data.</p>`;
    }
}

// ... [PASTE THE REST OF YOUR PREVIOUS RENDER/HELPER FUNCTIONS HERE] ...
// renderHome(), loadSubject(), renderSubjectDashboard(), renderList(), openViewer(), createCard(), etc.
// Important: Ensure createCard and updateState are defined or copied here.

// COPY these functions from your previous script.js:
// renderHome, loadSubject, renderSubjectDashboard, renderList, openViewer
// createCard, updateState, event listeners for back/close buttons

// --- Re-adding Helper Functions for clarity in this response ---

function renderHome() {
    updateState('home');
    ui.title.textContent = "Select Subject";
    ui.grid.innerHTML = "";
    Object.keys(subjectsList).forEach(key => {
        const sub = subjectsList[key];
        const tagsHtml = sub.tags ? sub.tags.map(t => `<span class="tag">${t}</span>`).join('') : '';
        createCard(`${sub.code}: ${sub.name}`, `<div class="tag-container">${tagsHtml}</div>`, () => loadSubject(key));
    });
}

async function loadSubject(key) {
    const subEntry = subjectsList[key];
    currentFolder = subEntry.folder;
    ui.title.textContent = "Loading...";
    ui.grid.innerHTML = '<p class="loading">Fetching data...</p>';
    try {
        const res = await fetch(`${currentFolder}/config.json`);
        currentSubjectData = await res.json();
        currentSubjectData.name = subEntry.name;
        currentSubjectData.key = key;
        renderSubjectDashboard();
    } catch (e) { console.error(e); renderHome(); }
}

function renderSubjectDashboard() {
    updateState('dashboard', currentSubjectData.key);
    ui.title.textContent = currentSubjectData.name;
    ui.grid.innerHTML = "";
    const d = currentSubjectData;
    if(d.intro) createCard("Intro & Guide", "Info", () => openViewer(d.intro.title, d.intro.file));
    if(d.syllabus) createCard("Syllabus", "Topics", () => openViewer(d.syllabus.title, d.syllabus.file));
    createCard("Study Materials", `${d.materials?.length||0} Chapters`, () => renderList('materials'));
    createCard("PYQs & Solutions", `${d.pyqs?.length||0} Papers`, () => renderList('pyqs'));
}

function renderList(type) {
    updateState('list', currentSubjectData.key, type);
    const items = currentSubjectData[type] || [];
    ui.title.textContent = type === 'materials' ? "Notes" : "PYQs";
    ui.grid.innerHTML = "";
    if(items.length === 0) { ui.grid.innerHTML = `<p class="loading">No content.</p>`; return; }
    items.forEach(item => createCard(item.title, item.desc, () => openViewer(item.title, item.file)));
}

async function openViewer(title, filename) {
    ui.grid.classList.add('hidden');
    ui.viewer.classList.remove('hidden');
    ui.backBtn.classList.add('hidden');
    ui.noteTitle.textContent = title;
    ui.noteBody.innerHTML = '<div class="loading">Loading...</div>';
    try {
        const res = await fetch(`${currentFolder}/${filename}`);
        const text = await res.text();
        if (typeof marked !== 'undefined') ui.noteBody.innerHTML = marked.parse(text);
        else ui.noteBody.innerHTML = `<pre>${text}</pre>`;
    } catch (e) { ui.noteBody.innerHTML = "Error loading."; }
}

function createCard(title, content, onClick) {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<h3>${title}</h3><div class="card-content">${content}</div>`;
    card.addEventListener('click', onClick);
    ui.grid.appendChild(card);
}

function updateState(view, subKey = null, listType = null) {
    state.view = view;
    state.currentSubjectKey = subKey;
    let progress = 0;
    if(view === 'home') progress = 10; else if(view === 'dashboard') progress = 50; else if(view === 'list') progress = 80; else progress = 100;
    ui.progress.style.width = `${progress}%`;
    let path = ['Home'];
    if(subKey && subjectsList[subKey]) path.push(subjectsList[subKey].code);
    if(listType) path.push(listType === 'materials' ? 'Materials' : 'PYQs');
    ui.breadcrumbs.textContent = path.join(' / ');
    if(view === 'home') ui.backBtn.classList.add('hidden'); else ui.backBtn.classList.remove('hidden');
}

// Listeners
ui.backBtn.addEventListener('click', () => {
    if(state.view === 'list') renderSubjectDashboard();
    else if(state.view === 'dashboard') renderHome();
});
ui.closeViewerBtn.addEventListener('click', () => {
    ui.viewer.classList.add('hidden');
    ui.grid.classList.remove('hidden');
    if(state.view === 'list') renderList(state.currentListType); else renderSubjectDashboard();
});

function initTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') { document.documentElement.setAttribute('data-theme', 'dark'); toggleIcons(true); }
    ui.themeBtn.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
        localStorage.setItem('theme', isDark ? 'light' : 'dark');
        toggleIcons(!isDark);
    });
}
function toggleIcons(isDark) {
    if (isDark) { ui.sunIcon.classList.remove('hidden'); ui.moonIcon.classList.add('hidden'); } 
    else { ui.sunIcon.classList.add('hidden'); ui.moonIcon.classList.remove('hidden'); }
}