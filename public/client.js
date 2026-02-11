// Cozy Chat Client

const socket = io();
let currentUser = null;

// DOM Elements
const joinModal = document.getElementById('join-modal');
const joinForm = document.getElementById('join-form');
const usernameInput = document.getElementById('username');
const chatContainer = document.getElementById('chat-container');
const messagesDiv = document.getElementById('messages');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const usersList = document.getElementById('users-list');
const userCount = document.getElementById('user-count');
const typingIndicator = document.getElementById('typing-indicator');
const typingText = document.getElementById('typing-text');

// Typing state
let typingTimeout = null;
let isTyping = false;

// Join form submission
joinForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  if (username) {
    currentUser = { username };
    socket.emit('join', username);
    joinModal.classList.add('hidden');
    chatContainer.classList.remove('hidden');
    messageInput.focus();
  }
});

// Message form submission
messageForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const msg = messageInput.value;
  if (msg.trim()) {
    socket.emit('chat message', msg);
    messageInput.value = '';
    handleTyping(false);
  }
});

// Typing detection
messageInput.addEventListener('input', () => {
  if (!isTyping && messageInput.value.trim()) {
    isTyping = true;
    socket.emit('typing', true);
  }
  
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    handleTyping(false);
  }, 1500);
});

function handleTyping(typing) {
  if (isTyping !== typing) {
    isTyping = typing;
    socket.emit('typing', typing);
  }
  clearTimeout(typingTimeout);
}

// Socket Events

// Receive messages
socket.on('message', (data) => {
  displayMessage(data);
  scrollToBottom();
});

// Update users list
socket.on('users', (users) => {
  updateUserList(users);
});

// Show typing indicator
socket.on('user typing', (data) => {
  if (data.isTyping) {
    typingText.textContent = `${data.username} is writing...`;
    typingIndicator.classList.remove('hidden');
  } else {
    typingIndicator.classList.add('hidden');
  }
});

// Helper Functions

function displayMessage(data) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${data.type}`;
  
  if (data.type === 'system') {
    messageDiv.innerHTML = `<span>${escapeHtml(data.text)}</span>`;
  } else if (data.type === 'chat') {
    const isOwn = data.user.username === currentUser?.username;
    if (isOwn) messageDiv.classList.add('own');
    
    const initial = data.user.username.charAt(0).toUpperCase();
    const time = formatTime(data.timestamp);
    
    messageDiv.innerHTML = `
      <div class="message-avatar" style="background-color: ${data.user.color}">
        ${escapeHtml(initial)}
      </div>
      <div class="message-content">
        <div class="message-header">
          <span class="message-username">${escapeHtml(data.user.username)}</span>
          <span class="message-time">${time}</span>
        </div>
        <div class="message-bubble">
          <p class="message-text">${escapeHtml(data.text)}</p>
        </div>
      </div>
    `;
  }
  
  messagesDiv.appendChild(messageDiv);
}

function updateUserList(users) {
  usersList.innerHTML = '';
  userCount.textContent = `(${users.length})`;
  
  users.forEach(user => {
    const li = document.createElement('li');
    const initial = user.username.charAt(0).toUpperCase();
    
    li.innerHTML = `
      <div class="user-avatar" style="background-color: ${user.color}; width: 32px; height: 32px; font-size: 0.85rem;">
        ${escapeHtml(initial)}
      </div>
      <span>${escapeHtml(user.username)}</span>
      <div class="user-status"></div>
    `;
    
    usersList.appendChild(li);
  });
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function scrollToBottom() {
  const container = document.getElementById('messages-container');
  container.scrollTop = container.scrollHeight;
}

// Focus username input on load
usernameInput.focus();
