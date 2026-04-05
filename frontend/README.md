# ChatApp — Frontend

A real-time chat application built with React. This is the frontend client that talks to an Express + MongoDB backend and lets users sign up, log in, and message each other with text and images.

I built this mainly to get hands-on with a few things I'd been wanting to explore — Zustand for state management (instead of Redux, which felt like overkill for this), Cloudinary image uploads via base64 encoding, and deploying a full-stack app across Vercel (both frontend and backend as separate projects).

**Live demo:** [chatapp-frontend-sandy-ten.vercel.app](https://chatapp-frontend-sandy-ten.vercel.app)

---

## What it does

- **Auth flow** — Sign up with name, email, password, and gender. Log in with email/password. Sessions are maintained via HTTP-only JWT cookies (set by the backend), so there's no token juggling on the frontend side.
- **One-on-one messaging** — Select a user from the sidebar and start chatting. Messages show up chronologically with timestamps.
- **Image sharing** — Attach images directly in the chat. They get encoded to base64 on the client, sent to the backend, uploaded to Cloudinary, and the URL is stored in MongoDB.
- **User search** — There's a "New Chat" modal where you can search users by email to start a conversation with someone who isn't in your sidebar yet.
- **Message deletion** — Right-click any message to get a context menu with "Delete for me" and (if you're the sender) "Delete for everyone". There's also a bulk "Delete entire chat" option in the chat header.
- **Sidebar filtering** — The sidebar only shows users you have active (non-deleted) messages with. Once you delete a conversation, that user disappears from your list.
- **Responsive layout** — Works on mobile. The sidebar and chat area toggle visibility on smaller screens with a back button.

---

## Tech stack

| Layer | What I used |
|---|---|
| UI Library | React 19 |
| Build tool | Vite 7 |
| Routing | React Router v7 |
| State management | Zustand |
| HTTP client | Axios |
| Notifications | react-hot-toast |
| Styling | Vanilla CSS (no frameworks) |
| Deployment | Vercel |

I went with **Zustand** because the state in this app is pretty straightforward — auth user info and chat data. Zustand's `create()` + `get()`/`set()` pattern made it really simple to write async actions (like API calls) without middleware boilerplate. Two stores handle everything: `useAuthStore` for authentication and `useChatStore` for messages and user lists.

I didn't use any CSS framework on purpose. The UI uses glassmorphism-style cards, animated floating bubbles on the login page, skeleton loaders, and a dark green color scheme inspired by WhatsApp. Writing it by hand gave me more control over things like the right-click context menu animations and responsive breakpoints.

---

## Project structure

```
chat_app/
├── public/
├── src/
│   ├── assets/
│   ├── lib/
│   │   └── axios.js            # Axios instance with base URL and credentials
│   ├── store/
│   │   ├── useAuthStore.js     # Auth state — login, signup, logout, check session
│   │   └── useChatStore.js     # Chat state — users, messages, send, delete, search
│   ├── App.jsx                 # Route definitions + auth guard + toast config
│   ├── App.css
│   ├── Home.jsx                # Login / Register page with tabbed forms
│   ├── Home.css
│   ├── Chat.jsx                # Main chat interface — sidebar + message area
│   ├── Chat.css
│   ├── index.css               # Global styles and CSS reset
│   └── main.jsx                # Entry point — BrowserRouter wrapping App
├── index.html
├── vite.config.js
├── vercel.json                 # SPA rewrite rule for Vercel
└── package.json
```

It's a pretty flat structure, no deep nesting. I kept it simple since the app only has two real "pages" — the auth page (`Home.jsx`) and the chat page (`Chat.jsx`). If it needed to grow, I'd probably break the sidebar, message list, and input bar into their own components.

---

## How the pieces connect

1. **App.jsx** runs `checkAuth()` on mount — it hits `GET /api/auth/check` to see if the user has a valid JWT cookie. If yes, the user is redirected to `/chat`. If not, they see the login page.

2. **Home.jsx** has two tabbed forms (Sign In / Create Account). Both call the auth store actions which POST to `/api/auth/login` or `/api/auth/signup`. On success, the backend sets an HTTP-only cookie and the store saves the user object.

3. **Chat.jsx** is where everything happens:
   - On mount, `getUsers()` fetches the sidebar list — these are users you've had conversations with.
   - Clicking a user calls `getMessages(userId)` which fetches the message history.
   - The message input supports text, images (via FileReader base64 encoding), or both.
   - Right-clicking a message opens a custom context menu with delete options.
   - The "New Chat" modal lets you search for users by email and start fresh conversations.

4. **Axios instance** (`lib/axios.js`) is configured with `withCredentials: true` so cookies are sent on every request. The base URL points to the deployed backend on Vercel.

---

## Getting it running locally

**Prerequisites:** Node.js 18+ and npm

```bash
# Clone the repo and navigate to the frontend
cd chat_app

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Vite will start on `http://localhost:5173`.

By default, the axios instance points to the deployed backend (`https://chatapp-backend-psi-mocha.vercel.app/api`). If you want to run the backend locally too, update the `baseURL` in `src/lib/axios.js`:

```js
const axiosInstance = axios.create({
    baseURL: "http://localhost:3000/api",
    withCredentials: true,
});
```

The backend expects a MongoDB connection string and a JWT secret in its `.env` file — check the backend README for that.

---

## Deployment

The frontend is deployed on **Vercel** as a static Vite build. The `vercel.json` has a single rewrite rule that sends all routes to `index.html` (standard SPA behavior so React Router can handle client-side routing):

```json
{
    "rewrites": [
        { "source": "/(.*)", "destination": "/index.html" }
    ]
}
```

To build for production:

```bash
npm run build
```

This creates a `dist/` folder that you can deploy to any static hosting.

---

## Design decisions & trade-offs

- **No WebSocket / real-time updates yet** — Right now, messages only show up when you open or refresh a chat. The backend has `socket.io` as a dependency (it's in `package.json`), so the plan is to add real-time message delivery and online indicators. Just haven't wired it up on the frontend yet.

- **No profile picture upload on the frontend** — The backend supports updating profile pics via Cloudinary, but I haven't built the UI for it. The auth store already has an `updateProfile` action ready to go.

- **Base64 image encoding** — Images are converted to base64 before sending. This keeps the implementation simple (no multipart form data, no presigned URLs) but it means large images result in large payloads. For a production app, I'd switch to direct-to-Cloudinary uploads from the browser.

- **Context menu for deletion** — I used a custom right-click menu instead of swipe gestures or action buttons. It works well on desktop but isn't the most mobile-friendly pattern. On mobile you'd want a long-press gesture or similar.

- **Session persistence via cookies** — No localStorage tokens. The JWT lives in an HTTP-only cookie that the browser sends automatically. This is more secure (no XSS access to the token) but means the frontend and backend need to handle CORS + credentials properly, and `sameSite: none` + `secure: true` is required for cross-origin Vercel deployments.

---

## Things I'd add next

- [ ] Socket.io integration for real-time message delivery
- [ ] Online/offline user indicators
- [ ] Profile picture upload UI
- [ ] Typing indicators ("User is typing...")
- [ ] Message read receipts
- [ ] Group chat support
- [ ] Push notifications (service worker)
- [ ] Dark/light theme toggle

---

## Backend

The backend is in the `../backend` directory. It's an Express.js API with MongoDB (Mongoose), JWT authentication, and Cloudinary for image storage. It's also deployed on Vercel as a serverless function. Check its own README for API docs and setup instructions.
