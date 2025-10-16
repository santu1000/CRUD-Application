// Improved CRUD using LocalStorage with export/import, search, modal edit and toast
const LS_KEY = 'crud_users_v2';
let users = JSON.parse(localStorage.getItem(LS_KEY)) || [];
let editId = null;

const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);

const userForm = $('#userForm');
const nameInput = $('#name');
const emailInput = $('#email');
const submitBtn = $('#submitBtn');
const userTableBody = $('#userTableBody');
const countEl = $('#count');
const toast = $('#toast');
const searchInput = $('#search');
const modal = $('#modal');
const editForm = $('#editForm');
const editName = $('#editName');
const editEmail = $('#editEmail');
const fileInput = $('#fileInput');

function saveToStorage(){ localStorage.setItem(LS_KEY, JSON.stringify(users)); }
function showToast(msg, timeout=2000){ toast.textContent = msg; toast.style.display='block'; setTimeout(()=>toast.style.display='none', timeout); }

function render(filter=''){
  userTableBody.innerHTML = '';
  const filtered = users.filter(u => (u.name+u.email).toLowerCase().includes(filter.toLowerCase()));
  countEl.textContent = `(${filtered.length})`;
  filtered.forEach(u => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(u.name)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td class="actions">
        <button class="btn edit" data-id="${u.id}">Edit</button>
        <button class="btn delete" data-id="${u.id}">Delete</button>
      </td>
    `;
    userTableBody.appendChild(tr);
  });
}

function escapeHtml(s){ return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

userForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();
  if(!name || !email){ showToast('Please fill name and email'); return; }
  if(!validateEmail(email)){ showToast('Enter a valid email'); return; }
  // prevent duplicate email
  if(users.some(u=>u.email===email)){
    showToast('Email already exists'); return;
  }
  const newUser = { id: Date.now().toString(36), name, email, created: new Date().toISOString() };
  users.unshift(newUser);
  saveToStorage();
  render(searchInput.value);
  userForm.reset();
  showToast('User added');
});

userTableBody.addEventListener('click', e=>{
  const id = e.target.dataset.id;
  if(!id) return;
  if(e.target.classList.contains('edit')){
    openEditModal(id);
  } else if(e.target.classList.contains('delete')){
    if(confirm('Delete this user?')) {
      users = users.filter(u=>u.id!==id);
      saveToStorage();
      render(searchInput.value);
      showToast('User deleted');
    }
  }
});

function openEditModal(id){
  const user = users.find(u=>u.id===id);
  if(!user) return;
  editId = id;
  editName.value = user.name;
  editEmail.value = user.email;
  modal.setAttribute('aria-hidden','false');
}

$('#cancelEdit').addEventListener('click', ()=> { modal.setAttribute('aria-hidden','true'); editId=null; });

editForm.addEventListener('submit', e=>{
  e.preventDefault();
  const name = editName.value.trim();
  const email = editEmail.value.trim().toLowerCase();
  if(!name || !email || !validateEmail(email)){ showToast('Invalid data'); return; }
  // check duplicate email except current
  if(users.some(u=>u.email===email && u.id!==editId)){ showToast('Email already in use'); return; }
  users = users.map(u => u.id===editId ? {...u, name, email, updated:new Date().toISOString()} : u);
  saveToStorage();
  render(searchInput.value);
  modal.setAttribute('aria-hidden','true'); editId=null;
  showToast('User updated');
});

$('#clearAll').addEventListener('click', ()=>{
  if(confirm('Remove all users from local storage?')) {
    users = []; saveToStorage(); render(); showToast('All users removed');
  }
});

searchInput.addEventListener('input', e => render(e.target.value));

$('#exportBtn').addEventListener('click', ()=>{
  const data = JSON.stringify(users, null, 2);
  const blob = new Blob([data], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'users-export.json'; a.click();
  URL.revokeObjectURL(url);
});

$('#importBtn').addEventListener('click', ()=> fileInput.click());
fileInput.addEventListener('change', e=>{
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const imported = JSON.parse(reader.result);
      if(!Array.isArray(imported)) throw new Error('Invalid format');
      // normalize and merge without duplicate emails
      const normalized = imported.map(u=>({ id: u.id || Date.now().toString(36), name: u.name||'', email:(u.email||'').toLowerCase() }));
      const merged = [...normalized, ...users];
      // remove duplicates by email keeping first occurrence
      const map = new Map();
      merged.forEach(u => { if(u.email && !map.has(u.email)) map.set(u.email, u); });
      users = Array.from(map.values());
      saveToStorage(); render(searchInput.value); showToast('Imported successfully');
    }catch(err){
      showToast('Failed to import: invalid JSON');
    }
  };
  reader.readAsText(file);
  fileInput.value = '';
});

// simple email validation
function validateEmail(email){
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// keyboard: close modal on Esc
document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ modal.setAttribute('aria-hidden','true'); editId=null; } });

// initial render
render();

// reset button toast
$('#resetBtn').addEventListener('click', ()=> showToast('Form cleared'));
