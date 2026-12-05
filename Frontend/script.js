const API = "";
let activeChatId = null;
let busy = false;
let recognition = null;

const $ = (id) => document.getElementById(id);
const historyList = $("historyList");
const welcome = $("welcome");
const chatArea = $("chatArea");
const messagesEl = $("messages");
const input = $("messageInput");

function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
async function api(path, options={}) {
  const response = await fetch(API + path, {
    headers: {"Content-Type":"application/json"}, ...options
  });
  if (!response.ok) {
    let detail = "Something went wrong.";
    try { detail = (await response.json()).detail || detail; } catch {}
    throw new Error(detail);
  }
  return response.json();
}
function showChatView(isChat) {
  welcome.classList.toggle("hidden", isChat);
  chatArea.classList.toggle("hidden", !isChat);
}
function safeText(text) {
  return String(text).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[c]);
}
function addMessage(role, content) {
  const wrap = document.createElement("div");
  wrap.className = `message ${role}`;
  const avatar = role === "assistant" ? "✦" : "🙂";
  wrap.innerHTML = `<div class="message-avatar">${avatar}</div>
    <div><div class="bubble">${safeText(content)}</div>
    ${role === "assistant" ? `<div class="message-actions"><button class="speak-answer">🔊 Listen</button><button class="copy-answer">Copy</button></div>` : ""}</div>`;
  if (role === "assistant") {
    wrap.querySelector(".speak-answer").addEventListener("click", () => speak(content));
    wrap.querySelector(".copy-answer").addEventListener("click", async () => {
      await navigator.clipboard.writeText(content); toast("Answer copied");
    });
  }
  messagesEl.appendChild(wrap);
  wrap.scrollIntoView({behavior:"smooth", block:"end"});
}
async function loadHistory() {
  const chats = await api("/api/chats");
  historyList.innerHTML = "";
  if (!chats.length) {
    historyList.innerHTML = `<div style="padding:10px;color:#aaa;font-size:11px">Your conversations will appear here.</div>`;
    return;
  }
  chats.forEach(chat => {
    const item = document.createElement("div");
    item.className = "history-item" + (chat.id === activeChatId ? " active" : "");
    item.innerHTML = `<span>◷</span><span class="history-name">${safeText(chat.title)}</span><button class="delete-chat" title="Delete chat">×</button>`;
    item.querySelector(".history-name").addEventListener("click", () => openChat(chat.id));
    item.querySelector(".delete-chat").addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!confirm("Delete this conversation?")) return;
      await api(`/api/chats/${chat.id}`, {method:"DELETE"});
      if (activeChatId === chat.id) { activeChatId = null; showChatView(false); $("topTitle").textContent = "New conversation"; }
      await loadHistory();
    });
    historyList.appendChild(item);
  });
}
async function createChat() {
  const grade = $("gradeSelect").value;
  const subject = $("subjectSelect").value;
  const chat = await api("/api/chats", {method:"POST", body:JSON.stringify({grade, subject})});
  activeChatId = chat.id;
  messagesEl.innerHTML = "";
  showChatView(true);
  $("topTitle").textContent = "New conversation";
  await loadHistory();
  input.focus();
  return chat;
}
async function openChat(id) {
  const chat = await api(`/api/chats/${id}`);
  activeChatId = chat.id;
  $("gradeSelect").value = chat.grade;
  $("subjectSelect").value = chat.subject;
  $("topTitle").textContent = chat.title;
  messagesEl.innerHTML = "";
  chat.messages.forEach(m => addMessage(m.role, m.content));
  showChatView(true);
  await loadHistory();
  $("sidebar").classList.remove("open");
}
async function sendMessage(textOverride) {
  const message = (textOverride ?? input.value).trim();
  if (!message || busy) return;
  busy = true; $("sendBtn").disabled = true;
  input.value = ""; input.style.height = "auto";
  try {
    if (!activeChatId) await createChat();
    addMessage("user", message);
    const typing = document.createElement("div");
    typing.className = "typing"; typing.textContent = "✦ Your learning buddy is thinking...";
    messagesEl.appendChild(typing);
    const result = await api("/api/chat", {method:"POST", body:JSON.stringify({chat_id:activeChatId, message})});
    typing.remove();
    addMessage("assistant", result.reply);
    $("topTitle").textContent = result.chat.title;
    await loadHistory();
  } catch (err) {
    const typing = messagesEl.querySelector(".typing"); if (typing) typing.remove();
    toast(err.message);
  } finally {
    busy = false; $("sendBtn").disabled = false; input.focus();
  }
}
function speak(text) {
  if (!("speechSynthesis" in window)) return toast("Speech output is not supported in this browser.");
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN"; utterance.rate = 0.94;
  window.speechSynthesis.speak(utterance);
}
function setupVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    $("voiceBtn").addEventListener("click", () => toast("Voice input works best in Chrome or Edge."));
    return;
  }
  recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => $("voiceBtn").classList.add("listening");
  recognition.onend = () => $("voiceBtn").classList.remove("listening");
  recognition.onerror = (event) => toast("Microphone issue: " + event.error);
  recognition.onresult = (event) => {
    const spoken = event.results[0][0].transcript;
    input.value = spoken; input.focus();
  };
  $("voiceBtn").addEventListener("click", () => {
    try { recognition.start(); } catch { recognition.stop(); }
  });
}
$("sendBtn").addEventListener("click", () => sendMessage());
input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 130) + "px";
});
$("newChatBtn").addEventListener("click", async () => {
  activeChatId = null; messagesEl.innerHTML = ""; showChatView(false);
  $("topTitle").textContent = "New conversation"; await loadHistory();
  $("sidebar").classList.remove("open"); input.focus();
});
$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
document.querySelectorAll(".suggestion").forEach(btn =>
  btn.addEventListener("click", () => sendMessage(btn.dataset.prompt))
);
async function init() {
  setupVoice();
  try {
    const status = await api("/api/health");
    $("modelStatus").textContent = `${status.provider === "groq" ? "Cloud" : "Local"} AI · ${status.model}`;
    await loadHistory();
  } catch {
    $("modelStatus").textContent = "AI connection unavailable";
    toast("Start the backend and AI model to begin.");
  }
}
init();
