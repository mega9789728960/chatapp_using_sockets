# ChatApp Backend

A REST API backend for a real-time chat application. Built with Express.js and MongoDB, deployed on Vercel as a serverless function.

I built this as the server-side piece of a full-stack chat app. The frontend is a separate React (Vite) project that talks to this API. The whole thing is live and working — not just a tutorial copy-paste.

## What it does

- User signup/login with hashed passwords and JWT-based auth
- Send and receive text messages + image messages (via Cloudinary)
- Search users by email to start new conversations
- Soft-delete messages ("delete for me") and hard-delete ("delete for everyone")
- Delete entire chat threads on a per-user basis
- Profile picture upload with Cloudinary integration
- Session persistence using HTTP-only cookies

## Tech Stack

| Layer         | Tech                        |
|---------------|-----------------------------|
| Runtime       | Node.js (ES Modules)        |
| Framework     | Express.js v5               |
| Database      | MongoDB (via Mongoose v9)   |
| Auth          | JWT + bcrypt                |
| File Storage  | Cloudinary                  |
| Deployment    | Vercel (Serverless)         |

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── dotenv.js            # loads env vars early
│   ├── controllers/
│   │   ├── auth.controller.js   # signup, login, logout, profile update, auth check
│   │   └── message.controller.js # send, get, search, delete messages
│   ├── lib/
│   │   ├── cloudinary.js        # cloudinary config
│   │   └── db.js                # mongo connection (singleton pattern)
│   ├── middlewares/
│   │   └── auth.middleware.js   # JWT verification, attaches user to req
│   ├── models/
│   │   ├── user.modals.js       # user schema
│   │   └── message.model.js     # message schema with soft-delete flags
│   ├── routes/
│   │   ├── auth.route.js        # auth endpoints
│   │   └── message.routes.js    # messaging endpoints
│   └── index.js                 # express app setup, middleware chain, route mounting
├── vercel.json                  # serverless deployment config
├── package.json
└── .gitignore
```

## API Endpoints

### Auth Routes — `/api/auth`

| Method | Endpoint           | Auth? | What it does                              |
|--------|--------------------|-------|-------------------------------------------|
| POST   | `/signup`          | No    | Create account, returns JWT cookie        |
| POST   | `/login`           | No    | Authenticate, returns JWT cookie          |
| POST   | `/logout`          | No    | Clears the JWT cookie                     |
| PUT    | `/update-profile`  | Yes   | Upload profile pic to Cloudinary          |
| GET    | `/check`           | Yes   | Returns current user if token is valid    |

### Message Routes — `/api/messages`

| Method | Endpoint                      | Auth? | What it does                                     |
|--------|-------------------------------|-------|--------------------------------------------------|
| GET    | `/users`                      | Yes   | Get sidebar users (only those with visible chats)|
| GET    | `/:id`                        | Yes   | Get message history with a specific user         |
| POST   | `/send/:id`                   | Yes   | Send text/image message to a user                |
| POST   | `/search`                     | Yes   | Search for a user by email                       |
| DELETE | `/:id`                        | Yes   | Delete message for everyone (sender only)        |
| PATCH  | `/deleteforme/:messageId`     | Yes   | Soft-delete a message just for yourself          |
| PATCH  | `/deletechat/:otherUserId`    | Yes   | Soft-delete an entire chat thread for yourself   |

## How Auth Works

Nothing fancy, but it's solid:

1. On signup, the password gets hashed with `bcrypt` (salt rounds: 10).
2. A JWT is created with the user's `_id` and signed with a secret. It's set as an HTTP-only cookie with `sameSite: "none"` and `secure: true` — this is needed because the frontend and backend are on different domains (cross-origin).
3. The `protectRoute` middleware grabs the token from the cookie, verifies it, looks up the user in the DB, and attaches the user doc to `req.user`. If anything fails, it returns a 401.
4. Token expiry is set to 15 days. No refresh token setup right now — keeping it simple.

I went with cookies over `Authorization` headers because it avoids having to deal with token storage on the client side. `httpOnly` means JavaScript can't access it, which helps with XSS.

## The Soft-Delete System

This was probably the trickiest part to get right. Here's how it works:

Each message has two boolean flags:
- `deleteformeforsender` — `true` means the sender has "deleted" this message
- `deleteformeforreceiver` — `true` means the receiver has "deleted" this message

When someone hits "delete for me", the backend flips the appropriate flag based on whether they're the sender or receiver. If **both** flags end up `true`, the message gets permanently removed from the database — no point keeping it if nobody can see it.

For "delete entire chat", it runs `updateMany` to flip the flag for all messages in that conversation at once.

The sidebar query also respects these flags — it only shows users where at least one message is still visible to the logged-in user. This way, if you delete an entire chat, that person disappears from your sidebar.

## Database Connection Strategy

Since this runs on Vercel (serverless), every request could potentially spin up a new instance. I couldn't just connect once on startup and forget about it. So I used a singleton pattern:

```js
let isConnected = false;

const connectDB = async () => {
    if (isConnected) return;
    // ...connect and set isConnected = true
};
```

The connection check runs as middleware before every request. If we're already connected, it's a no-op. If not, it connects. This avoids the "MongoClient must be connected before calling db operations" errors you get in serverless envs.

I also set `serverSelectionTimeoutMS: 10000` because the default timeout is way too long for a serverless function — if Mongo is down, I'd rather fail fast than make the user wait 30 seconds.

## Image Handling

Images are sent as base64 strings from the frontend. The backend uploads them directly to Cloudinary and stores the returned URL in the database. I put a `5mb` limit on JSON payloads (`express.json({ limit: "5mb" })`) to handle image uploads without choking, but also to not let someone send absurdly large payloads.

This works for a chat app where people send photos occasionally. If you needed to handle video or large files, you'd want presigned URLs or a different upload flow entirely.

## Environment Variables

Create a `.env` file in the root with these:

```
MONGOODB_URI=your_mongodb_connection_string
JWT_SECRET=some_random_secret_string
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
PORT=3000
```

## Running Locally

```bash
# install deps
npm install

# start dev server with hot reload
npm run dev
```

The server will start on `http://localhost:3000` (or whatever PORT you set). In development mode, it calls `app.listen()`. In production (Vercel), the app is exported as a default module and Vercel handles the rest.

## Deployment

This is deployed on Vercel using their serverless function setup. The `vercel.json` routes everything to `src/index.js`:

```json
{
    "version": 2,
    "builds": [{ "src": "src/index.js", "use": "@vercel/node" }],
    "routes": [{ "src": "/(.*)", "dest": "src/index.js" }]
}
```

CORS is configured to allow both `localhost:5173` (local dev) and the production frontend URL.

## Things I'd Improve

Being honest, there are things I'd do differently if I were building this from scratch again or taking it further:

- **Add Socket.IO for real-time**: Right now messages are fetched via REST polling. I have `socket.io` in the dependencies but the real-time layer isn't wired up yet. That's the next step.
- **Input validation**: I'm doing basic checks ("is this field empty?"), but I'd want something like `zod` or `joi` for proper schema validation.
- **Rate limiting**: There's nothing stopping someone from spamming the API. Would add `express-rate-limit` at minimum.
- **Pagination**: The message history query returns everything at once. For a chat with thousands of messages, this would be slow. Cursor-based pagination would fix it.
- **Error handling**: The error responses are consistent but generic. A custom error class with proper error codes would make debugging easier on the frontend.
- **Tests**: No tests yet. Would add integration tests for the auth flow and message CRUD at the very least.

## License

ISC
