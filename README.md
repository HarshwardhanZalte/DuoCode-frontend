# ⚡ DuoCode - Private Developer Collaboration Platform

A **full-stack, real-time private workspace** for developers. Built with futuristic dark UI, featuring live chat, collaborative code editing, voice/video calls, file sharing, and Kanban task management.

---

### Frontend Setup

```bash
cd frontend

# Copy env
copy .env.example .env

# Install dependencies (already done)
npm install

# Start dev server
npm run dev
```

## 🎮 Features

| Feature | Tech |
|---------|------|
| 🔐 JWT Authentication | DRF SimpleJWT |
| 💬 Real-time Chat | Django Channels + WebSocket |
| ✍️ Typing Indicator | WebSocket broadcast |
| ✅ Message Status (sent/seen) | WebSocket |
| 😀 Reactions / Reply / Edit / Delete / Pin / Forward | WebSocket |
| 🖥️ Code Editor | Monaco Editor |
| ▶️ Code Execution (Python/JS/C++) | Subprocess sandbox |
| 🔁 Real-time Task Board | WebSocket + @dnd-kit |
| 📁 File Sharing | Django FileField + drag-and-drop |
| 📞 Voice Call | WebRTC P2P |
| 📹 Video Call | WebRTC P2P |
| 🖥️ Screen Share | getDisplayMedia() |
| 🌙 Futuristic Dark UI | Tailwind CSS + Framer Motion |

---
### Frontend (`.env`)
```env
VITE_API_URL=http://localhost:8000/api
VITE_WS_URL=ws://localhost:8000
```

## ⌨️ Keyboard Shortcuts (Code Editor)

| Shortcut | Action |
|----------|--------|
| `Ctrl+S` | Save session |
| `Ctrl+Enter` | Run code |

---

Built with ❤️ for developers — private, fast, beautiful.
