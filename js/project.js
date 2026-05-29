// ------------------ PROJECT FUNCTIONS ------------------

function createProject(){

    let projectName = prompt("Enter Project Name");

    if(projectName){

        let projects = JSON.parse(localStorage.getItem("projects")) || [];

        projects.push({
            name: projectName,
            tasks: []
        });

        localStorage.setItem("projects", JSON.stringify(projects));

        displayProjects();
    }
}

function displayProjects(){

    let projects = JSON.parse(localStorage.getItem("projects")) || [];

    let list = document.getElementById("projectList");

    if(!list) return;

    list.innerHTML = "";

    projects.forEach(function(project, index){

        let li = document.createElement("li");

        li.textContent = project.name;

        let openBtn = document.createElement("button");

        openBtn.textContent = "Open";

        openBtn.onclick = function(){

            localStorage.setItem("currentProject", index);

            alert("Project opened");

        };

        li.appendChild(openBtn);

        list.appendChild(li);

    });
}


// ------------------ TASK FUNCTIONS ------------------
function addTask(){

    let taskInput = document.getElementById("taskInput");

    if(!taskInput) return;

    let taskName = taskInput.value;

    if(taskName){

        let projects = JSON.parse(localStorage.getItem("projects")) || [];

        let currentProject = localStorage.getItem("currentProject");

        if(currentProject === null){
            alert("Open a project first");
            return;
        }

        projects[currentProject].tasks.push({
            name: taskName,
            completed: false
        });

        localStorage.setItem("projects", JSON.stringify(projects));

        taskInput.value = "";

        displayTasks();
    }
}


function displayTasks(){

    let projects = JSON.parse(localStorage.getItem("projects")) || [];

    let currentProject = localStorage.getItem("currentProject");

    if(currentProject === null) return;

    let tasks = projects[currentProject].tasks;

    let pendingList = document.getElementById("pendingTasks");
    let completedList = document.getElementById("completedTasks");

    if(!pendingList || !completedList) return;

    pendingList.innerHTML = "";
    completedList.innerHTML = "";

    tasks.forEach(function(task, index){

        let li = document.createElement("li");
        li.textContent = task.name;

        // Complete Button
        let completeBtn = document.createElement("button");
        completeBtn.textContent = "Complete";

        completeBtn.onclick = function(){

            tasks[index].completed = true;

            localStorage.setItem("projects", JSON.stringify(projects));

            displayTasks();
        };

        // Delete Button
        let deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";

        deleteBtn.onclick = function(){

            tasks.splice(index,1);

            localStorage.setItem("projects", JSON.stringify(projects));

            displayTasks();
        };

        li.appendChild(completeBtn);
        li.appendChild(deleteBtn);

        if(task.completed){
            completedList.appendChild(li);
        }else{
            pendingList.appendChild(li);
        }

    });

    updateProgress();
}

// ------------------ PROGRESS BAR ------------------

function updateProgress(){

    let projects = JSON.parse(localStorage.getItem("projects")) || [];

    let currentProject = localStorage.getItem("currentProject");

    if(currentProject === null) return;

    let tasks = projects[currentProject].tasks;

    let total = tasks.length;

    let completed = tasks.filter(task => task.completed).length;

    let progress = 0;

    if(total > 0){
        progress = (completed / total) * 100;
    }

    let progressBar = document.getElementById("progressBar");
    let progressText = document.getElementById("progressText");

    if(progressBar){
        progressBar.value = progress;
    }

    if(progressText){
        progressText.innerText = Math.round(progress) + "% completed";
    }
}


// ------------------ LOGOUT ------------------

function logout(){

    alert("Logged out");

    window.location.href = "login.html";
}


// ------------------ INITIAL LOAD ------------------

displayProjects();
displayTasks();
updateProgress();