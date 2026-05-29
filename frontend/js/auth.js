const API_BASE = (window.location.origin || 'http://localhost:5000') + '/api';

function getAuthHeaders(){
    const token = localStorage.getItem('token');
    if(!token) return { 'Content-Type': 'application/json' };
    return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token };
}

// Signup -> POST /api/signup
document.getElementById("signupForm")?.addEventListener("submit", async function(e){
    e.preventDefault();

    let username = document.getElementById("username").value;
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    try{
        const res = await fetch(API_BASE + '/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        if(res.ok){
            alert('Signup successful');
            window.location.href = 'login.html';
        }else{
            const data = await res.json();
            alert(data.msg || 'Signup failed');
        }
    }catch(err){
        alert('Network error');
    }
});


// Login -> POST /api/login
document.getElementById("loginForm")?.addEventListener("submit", async function(e){
    e.preventDefault();

    let email = document.getElementById("loginEmail").value;
    let password = document.getElementById("loginPassword").value;

    try{
        const res = await fetch(API_BASE + '/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if(res.ok){
            const data = await res.json();
            localStorage.setItem('token', data.access_token);
            localStorage.setItem('user', JSON.stringify(data.user));
            window.location.href = 'dashboard.html';
        }else{
            const data = await res.json();
            alert(data.msg || 'Login failed');
        }
    }catch(err){
        alert('Network error');
    }
});

function logout(){
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}
