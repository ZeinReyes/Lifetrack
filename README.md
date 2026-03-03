# LifeTrack — Personal Life Management App

A full-stack MERN application for tracking habits, tasks, notes, goals, finances, and journal entries — all in one place.

---

## ✨ Features

| Module | Description |
|---|---|
| **🔐 Auth** | Register, Login, Forgot/Reset Password, JWT sessions |
| **📊 Dashboard** | Unified overview with stats, charts, and quick-glance widgets |
| **⚡ Habits** | Daily habit tracker with month heatmap, streaks, and categories |
| **✅ Tasks** | Kanban board (To Do / In Progress / Done) with priority levels |
| **📝 Notes** | Sticky-note style with tags, colors, pin, and search |
| **🎯 Goals** | Goal tracking with milestones, progress sliders, and deadlines |
| **💰 Finance** | Income/expense tracking with pie charts and category breakdown |
| **📔 Journal** | Daily journaling with mood tracking and gratitude prompts |
| **👤 Profile** | Edit name, change password |

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- npm or yarn

### 1. Clone and install
```bash
git clone <your-repo>
cd lifetrack
npm run install-all
```

### 2. Configure environment
```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/lifetrack
JWT_SECRET=your_super_secret_key_here_make_it_long
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:3000

# Email (for password reset) — optional but recommended
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_app_password   # Generate in Google Account > Security > App Passwords
EMAIL_FROM=LifeTrack <your@gmail.com>
```

### 3. Start development
```bash
# From root — starts both server and client
npm run dev

# Or separately:
npm run server   # http://localhost:5000
npm run client   # http://localhost:3000
```

### 4. Open the app
Go to **http://localhost:3000** and create your account.

---

## 📁 Project Structure

```
lifetrack/
├── server/
│   ├── index.js              # Express app entry
│   ├── middleware/
│   │   └── auth.js           # JWT verification
│   ├── models/
│   │   ├── User.js
│   │   ├── Habit.js
│   │   ├── Note.js
│   │   ├── Goal.js
│   │   ├── Task.js
│   │   ├── Finance.js        # Transaction + Budget models
│   │   └── Journal.js
│   └── routes/
│       ├── auth.js
│       ├── habits.js
│       ├── notes.js
│       ├── goals.js
│       ├── tasks.js
│       ├── finance.js
│       ├── journal.js
│       └── dashboard.js
│
└── client/
    └── src/
        ├── App.js
        ├── context/
        │   └── AuthContext.js
        ├── utils/
        │   └── api.js          # Axios with auth interceptor
        ├── styles/
        │   └── global.css      # Design system + variables
        ├── components/
        │   └── layout/
        │       ├── Layout.js
        │       ├── Sidebar.js
        │       └── Topbar.js
        └── pages/
            ├── Login.js
            ├── Register.js
            ├── ForgotPassword.js
            ├── ResetPassword.js
            ├── Dashboard.js
            ├── Habits.js
            ├── Tasks.js
            ├── Notes.js
            ├── Goals.js
            ├── Finance.js
            ├── Journal.js
            └── Profile.js
```

---

## 🗄️ API Endpoints

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/forgot-password` | Send reset email |
| PUT | `/api/auth/reset-password/:token` | Reset password |
| PUT | `/api/auth/update-profile` | Update profile |
| PUT | `/api/auth/change-password` | Change password |

### All other routes follow REST convention:
- `GET /api/{resource}` — list all
- `POST /api/{resource}` — create
- `PUT /api/{resource}/:id` — update
- `DELETE /api/{resource}/:id` — delete

Resources: `habits`, `notes`, `goals`, `tasks`, `finance/transactions`, `finance/budgets`, `journal`, `dashboard`

---

## 🎨 Tech Stack

**Backend:** Node.js, Express, MongoDB, Mongoose, JWT, Bcrypt, Nodemailer  
**Frontend:** React 18, React Router v6, Recharts, Framer Motion, React Hot Toast, Lucide Icons, date-fns  
**Design:** Custom CSS design system with CSS variables, dark theme

---

## 🔒 Security Features
- Password hashing with bcrypt (12 rounds)
- JWT authentication with expiry
- Rate limiting on API routes
- Password reset tokens expire in 10 minutes
- Input validation with express-validator

---

## 🚢 Deployment

### MongoDB Atlas (free tier)
1. Create cluster at mongodb.com/atlas
2. Get connection string
3. Replace `MONGODB_URI` in `.env`

### Backend (Railway / Render)
1. Push server folder
2. Set environment variables
3. Start command: `node index.js`

### Frontend (Vercel / Netlify)
1. Push client folder
2. Build command: `npm run build`
3. Set `REACT_APP_API_URL` if using separate domains
