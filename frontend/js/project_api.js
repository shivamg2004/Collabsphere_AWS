const API_BASE = (window.location.origin || 'http://localhost:5000') + '/api';

function getAuthHeaders(){
    const token = localStorage.getItem('token');
    if(!token) return { 'Content-Type': 'application/json' };
    return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token };
}

// ------------------ PROJECT FUNCTIONS ------------------
async function createProject(){
    const name = prompt('Enter Project Name');
    if(!name) return;
    try{
        const res = await fetch(API_BASE + '/projects', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ name })
        });
        if(res.ok){
            displayProjects();
        }else if(res.status === 401){
            window.location.href = 'login.html';
        }else{
            const d = await res.json(); alert(d.msg || 'Failed');
        }
    }catch(err){ alert('Network error'); }
}

async function displayProjects(){
    const list = document.getElementById('projectList');
    if(!list) return;
    list.innerHTML = '';
    try{
        const res = await fetch(API_BASE + '/projects', { headers: getAuthHeaders() });
        if(res.ok){
            const data = await res.json();
            data.projects.forEach(p => {
                const li = document.createElement('li');
                li.textContent = p.name + ' ';
                const openBtn = document.createElement('button');
                openBtn.textContent = 'Open';
                openBtn.onclick = () => { localStorage.setItem('currentProjectId', p.id); displayTasks(); };
                li.appendChild(openBtn);
                list.appendChild(li);
            });
        }else if(res.status === 401){ window.location.href = 'login.html'; }
    }catch(err){ console.error(err); }
}


// ------------------ TASK FUNCTIONS ------------------
async function addTask(){
    const input = document.getElementById('taskInput');
    if(!input) return;
    const name = input.value.trim();
    if(!name){ alert('Enter task'); return; }
    const projectId = localStorage.getItem('currentProjectId');
    if(!projectId){ alert('Open a project first'); return; }

    const assigneeSelect = document.getElementById('assigneeSelect');
    const dueDateInput = document.getElementById('dueDate');
    const assignee_id = assigneeSelect && assigneeSelect.value ? Number(assigneeSelect.value) : null;
    const due_date = dueDateInput && dueDateInput.value ? dueDateInput.value : null;
    try{
        const res = await fetch(API_BASE + `/projects/${projectId}/tasks`, {
            method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ name, assignee_id, due_date })
        });
        if(res.ok){ input.value=''; displayTasks(); }
        else if(res.status===401) window.location.href='login.html';
        else { const d=await res.json(); alert(d.msg||'Failed'); }
    }catch(err){ alert('Network error'); }
}

async function displayTasks(){
    const projectId = localStorage.getItem('currentProjectId');
    if(!projectId) return;
    try{
        const res = await fetch(API_BASE + `/projects/${projectId}`, { headers: getAuthHeaders() });
        if(res.ok){
            const data = await res.json();
            // populate assignee selector
            const assigneeSelect = document.getElementById('assigneeSelect');
            if(assigneeSelect){
                assigneeSelect.innerHTML = '<option value="">(Unassigned)</option>';
                data.members.forEach(m => {
                    const opt = document.createElement('option'); opt.value = m.id; opt.textContent = m.username + ' ('+m.email+')';
                    assigneeSelect.appendChild(opt);
                });
            }
            const pendingList = document.getElementById('pendingTasks');
            const completedList = document.getElementById('completedTasks');
            if(!pendingList || !completedList) return;
            pendingList.innerHTML = '';
            completedList.innerHTML = '';
            data.tasks.forEach(t => {
                const li = document.createElement('div');
                li.className = 'task';
                const left = document.createElement('div'); left.textContent = t.name;
                const meta = document.createElement('div'); meta.style.textAlign='right';
                const assigneeName = t.assignee_id ? (data.members.find(m=>m.id===t.assignee_id)?.username || 'User') : '';
                if(assigneeName) meta.innerHTML = '<div style="font-size:0.9rem;color:#374151">Assignee: '+assigneeName+'</div>';
                if(t.due_date) meta.innerHTML += '<div style="font-size:0.85rem;color:#6b7280">Due: '+(new Date(t.due_date)).toLocaleDateString()+'</div>';
                const completeBtn = document.createElement('button');
                completeBtn.textContent = t.status === 'completed' ? 'Undo' : 'Complete';
                completeBtn.onclick = async () => {
                    const newStatus = t.status === 'completed' ? 'pending' : 'completed';
                    await fetch(API_BASE + `/projects/${projectId}/tasks/${t.id}`, {
                        method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify({ status: newStatus })
                    }); displayTasks();
                };
                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = 'Delete';
                deleteBtn.onclick = async () => { await fetch(API_BASE + `/projects/${projectId}/tasks/${t.id}`, { method: 'DELETE', headers: getAuthHeaders() }); displayTasks(); };
                const rightWrap = document.createElement('div'); rightWrap.appendChild(completeBtn); rightWrap.appendChild(deleteBtn); rightWrap.appendChild(meta);
                li.appendChild(left); li.appendChild(rightWrap);
                if(t.status === 'completed') completedList.appendChild(li); else pendingList.appendChild(li);
            });
            updateProgressFromTasks(data.tasks);
        }else if(res.status===401) window.location.href='login.html';
    }catch(err){ console.error(err); }
}

function updateProgressFromTasks(tasks){
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    let progress = 0; if(total>0) progress = (completed/total)*100;
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');
    if(progressBar) progressBar.value = progress;
    if(progressText) progressText.innerText = Math.round(progress) + '% completed';
}


// ------------------ LOGOUT ------------------
function logout(){ localStorage.removeItem('token'); window.location.href = 'login.html'; }


// ------------------ INITIAL LOAD ------------------
displayProjects();
displayTasks();
