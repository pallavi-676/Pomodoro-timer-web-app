let TIME_FOCUS = 25 * 60;
let TIME_SHORT_BREAK = 5 * 60;
let TIME_LONG_BREAK = 15 * 60;

let timeLeft = TIME_FOCUS;
let timerId = null;
let currentMode = 'focus';
let sessionsCompleted = 0;
let totalSessions = 0;

const timeDisplay = document.getElementById('time-display');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');
const btnFocus = document.getElementById('mode-focus');
const btnBreak = document.getElementById('mode-break');
const btnLongBreak = document.getElementById('mode-long-break');
const circle = document.getElementById('progress-circle');
const headerText = document.querySelector('header h1');
const alarmSound = document.getElementById('alarm-sound');

const elSessionCounter = document.getElementById('session-counter');
const elCycleTracker = document.getElementById('cycle-tracker');

const modalSettings = document.getElementById('settings-modal');
const btnSettings = document.getElementById('btn-settings');
const btnCloseSettings = document.getElementById('btn-close-settings');
const btnSaveSettings = document.getElementById('btn-save-settings');
const inputFocus = document.getElementById('input-focus');
const inputShortBreak = document.getElementById('input-short-break');
const inputLongBreak = document.getElementById('input-long-break');

const radius = circle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
circle.style.strokeDasharray = `${circumference} ${circumference}`;
circle.style.strokeDashoffset = 0;

function setProgress(percent) {
    const offset = circumference - (percent / 100) * circumference;
    circle.style.strokeDashoffset = offset;
}

function updateDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    let modeName = "Focus";
    if (currentMode === 'shortBreak') modeName = "Short Break";
    if (currentMode === 'longBreak') modeName = "Long Break";
    document.title = `${timeDisplay.textContent} - ${modeName}`;
    let totalTime = TIME_FOCUS;
    if (currentMode === 'shortBreak') totalTime = TIME_SHORT_BREAK;
    if (currentMode === 'longBreak') totalTime = TIME_LONG_BREAK;

    const progress = (timeLeft / totalTime) * 100;
    setProgress(progress);
}

function updateStats() {
    elSessionCounter.textContent = `Total Sessions: ${totalSessions}`;
    elCycleTracker.textContent = `Cycle: ${sessionsCompleted % 4}/4`;
}

function switchMode(newMode) {
    if (currentMode === newMode) return;

    currentMode = newMode;
    switch (newMode) {
        case 'focus':
            timeLeft = TIME_FOCUS;
            headerText.textContent = 'Focus';
            break;
        case 'shortBreak':
            timeLeft = TIME_SHORT_BREAK;
            headerText.textContent = 'Short Break';
            break;
        case 'longBreak':
            timeLeft = TIME_LONG_BREAK;
            headerText.textContent = 'Long Break';
            break;
    }

    document.body.classList.toggle('break-mode', currentMode === 'shortBreak');
    document.body.classList.toggle('long-break-mode', currentMode === 'longBreak');

    btnFocus.classList.toggle('active', currentMode === 'focus');
    btnBreak.classList.toggle('active', currentMode === 'shortBreak');
    btnLongBreak.classList.toggle('active', currentMode === 'longBreak');

    pauseTimer();
    updateDisplay();
}

function startTimer() {
    if (timerId !== null) return;

    btnStart.classList.add('hidden');
    btnPause.classList.remove('hidden');

    timerId = setInterval(() => {
        timeLeft--;
        updateDisplay();

        if (timeLeft <= 0) {
            handleTimerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    clearInterval(timerId);
    timerId = null;

    btnPause.classList.add('hidden');
    btnStart.classList.remove('hidden');
}

function resetTimer() {
    pauseTimer();
    switch (currentMode) {
        case 'focus': timeLeft = TIME_FOCUS; break;
        case 'shortBreak': timeLeft = TIME_SHORT_BREAK; break;
        case 'longBreak': timeLeft = TIME_LONG_BREAK; break;
    }
    updateDisplay();
}

function playAlarm() {
    alarmSound.currentTime = 0;
    alarmSound.play().catch(e => console.log("Audio play blocked", e));
}

function showNotification(message) {
    if ("Notification" in window) {
        if (Notification.permission === "granted") {
            new Notification(message);
        } else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    new Notification(message);
                }
            });
        }
    }
}

function handleTimerComplete() {
    pauseTimer();
    playAlarm();

    if (currentMode === 'focus') {
        sessionsCompleted++;
        totalSessions++;
        updateStats();
        showNotification("Focus session complete! Time for a break.");

        if (sessionsCompleted % 4 === 0) {
            switchMode('longBreak');
        } else {
            switchMode('shortBreak');
        }
    } else {
        showNotification("Break is over! Ready to focus?");
        switchMode('focus');
    }
}

btnStart.addEventListener('click', startTimer);
btnPause.addEventListener('click', pauseTimer);
btnReset.addEventListener('click', resetTimer);

btnFocus.addEventListener('click', () => switchMode('focus'));
btnBreak.addEventListener('click', () => switchMode('shortBreak'));
btnLongBreak.addEventListener('click', () => switchMode('longBreak'));

btnSettings.addEventListener('click', openSettings);
btnCloseSettings.addEventListener('click', closeSettings);
btnSaveSettings.addEventListener('click', saveSettings);
modalSettings.addEventListener('click', (e) => {
    if (e.target === modalSettings) closeSettings();
});

document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    switch (e.key.toLowerCase()) {
        case ' ': // Spacebar
            e.preventDefault(); // Prevent scrolling
            if (timerId === null) startTimer();
            else pauseTimer();
            break;
        case 'r': // R to reset
            resetTimer();
            break;
        case 's': // S to skip/switch
            handleTimerComplete();
            break;
    }
});

if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}
function openSettings() {
    inputFocus.value = TIME_FOCUS / 60;
    inputShortBreak.value = TIME_SHORT_BREAK / 60;
    inputLongBreak.value = TIME_LONG_BREAK / 60;
    modalSettings.classList.remove('hidden');
}

function closeSettings() {
    modalSettings.classList.add('hidden');
}

function saveSettings() {
    const newFocus = parseInt(inputFocus.value);
    const newShort = parseInt(inputShortBreak.value);
    const newLong = parseInt(inputLongBreak.value);

    if (newFocus > 0) TIME_FOCUS = newFocus * 60;
    if (newShort > 0) TIME_SHORT_BREAK = newShort * 60;
    if (newLong > 0) TIME_LONG_BREAK = newLong * 60;

    closeSettings();
    resetTimer();
}

function loadStats() {
    const savedSessions = localStorage.getItem('pomodoroTotalSessions');
    if (savedSessions) {
        totalSessions = parseInt(savedSessions);
    }
    updateStats();
}

window.addEventListener('beforeunload', () => {
    localStorage.setItem('pomodoroTotalSessions', totalSessions);
});
let tasks = JSON.parse(localStorage.getItem('pomodoroTasks') || '[]');

const taskInput = document.getElementById('task-input');
const btnAddTask = document.getElementById('btn-add-task');
const taskList = document.getElementById('task-list');

function saveTasks() {
    localStorage.setItem('pomodoroTasks', JSON.stringify(tasks));
}

function renderTasks() {
    taskList.innerHTML = '';
    tasks.forEach((task, index) => {
        const li = document.createElement('li');
        li.className = `task-item${task.done ? ' done' : ''}`;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.done;
        checkbox.addEventListener('change', () => toggleTask(index));

        const label = document.createElement('span');
        label.className = 'task-label';
        label.textContent = task.text;

        const delBtn = document.createElement('button');
        delBtn.className = 'task-delete-btn';
        delBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14H6L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4h6v2"></path></svg>`;
        delBtn.addEventListener('click', () => deleteTask(index));

        li.appendChild(checkbox);
        li.appendChild(label);
        li.appendChild(delBtn);
        taskList.appendChild(li);
    });
}

function addTask() {
    const text = taskInput.value.trim();
    if (!text) return;

    tasks.push({ text, done: false });
    saveTasks();
    renderTasks();
    taskInput.value = '';
    taskInput.focus();
}

function toggleTask(index) {
    tasks[index].done = !tasks[index].done;
    saveTasks();
    renderTasks();
}

function deleteTask(index) {
    tasks.splice(index, 1);
    saveTasks();
    renderTasks();
}

btnAddTask.addEventListener('click', addTask);
taskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTask();
});

loadStats();
renderTasks();
updateDisplay();
