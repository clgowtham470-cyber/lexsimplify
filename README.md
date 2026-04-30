# LexSimplify — Legal Document Plain Language Translator

> Upload legal documents and get AI-powered plain language translations with risk analysis.

Built with **Next.js 14**, **Node.js/Express**, **MySQL (XAMPP)**, and **Claude AI**.

---

## Prerequisites

- **Node.js** 18+ and npm
- **XAMPP** with MySQL running
- **Anthropic API Key** (for Claude AI)

---

## XAMPP Setup

1. Start **XAMPP Control Panel**
2. Click **Start** for **Apache** and **MySQL**
3. Open phpMyAdmin at [http://localhost/phpmyadmin](http://localhost/phpmyadmin)
4. Create a new database:
   ```sql
   CREATE DATABASE lexsimplify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

---

## Installation

```bash
# 1. Clone and navigate to project
cd lexsimplify

# 2. Install API dependencies
cd apps/api
npm install

# 3. Configure environment
# Edit apps/api/.env and set your ANTHROPIC_API_KEY
# Default DB settings work with XAMPP (root, no password)

# 4. Install frontend dependencies
cd ../web
npm install

# 5. Return to root
cd ../..
```

---

## Environment Variables

### Backend (`apps/api/.env`)
```
ANTHROPIC_API_KEY=sk-ant-your-key-here
DB_HOST=localhost
DB_PORT=3306
DB_NAME=lexsimplify
DB_USER=root
DB_PASS=
JWT_SECRET=your_random_secret_here
PORT=3001
MAX_FILE_MB=20
UPLOAD_DIR=./uploads
```

### Frontend (`apps/web/.env.local`)
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

---

## Running the Application

### Start Backend (Terminal 1)
```bash
cd apps/api
npm run dev
# Server starts on http://localhost:3001
# Database tables are auto-created on first run
```

### Seed Demo Data (Terminal 2, optional)
```bash
cd database
npx ts-node seeders/seed.ts
# Creates demo user: demo@lexsimplify.com / demo123
```

### Start Frontend (Terminal 3)
```bash
cd apps/web
npm run dev
# App opens on http://localhost:3000
```

---

## Demo Login

After running the seeder:
- **Email:** `demo@lexsimplify.com`
- **Password:** `demo123`

---

## Features

| Feature | Description |
|---------|-------------|
| **Document Upload** | PDF and image support with drag-and-drop |
| **AI Analysis** | Claude AI extracts, simplifies, and rates each clause |
| **Risk Detection** | Color-coded risk levels (safe / caution / danger) |
| **Missing Clauses** | Identifies standard protections absent from your document |
| **Chat Assistant** | Ask questions about your document in English or Hindi |
| **PDF Export** | Download a styled, color-coded analysis report |
| **Real-time Progress** | SSE-powered progress bar during analysis |

---

## Tech Stack

- **Frontend:** Next.js 14 (App Router), Tailwind CSS, Framer Motion, React Query
- **Backend:** Node.js, Express, TypeScript
- **Database:** MySQL (XAMPP), Sequelize ORM
- **AI:** Claude AI (Anthropic)
- **Other:** pdfkit, pdf-parse, tesseract.js, JWT auth

---

## Project Structure

```
lexsimplify/
├── apps/
│   ├── web/          # Next.js 14 frontend
│   │   ├── app/      # Pages (landing, login, register, dashboard, document viewer)
│   │   └── lib/      # API client, auth context
│   └── api/          # Express backend
│       └── src/
│           ├── config/      # Database & app config
│           ├── middleware/  # Auth, upload
│           ├── models/     # Sequelize models
│           ├── routes/     # Auth & document routes
│           └── services/   # Claude AI, pipeline, PDF export
├── packages/shared/  # Shared TypeScript types
├── database/
│   └── seeders/      # Demo data
└── README.md
```

---

## Security

- JWT authentication with 7-day expiry
- Server-side only AI API calls
- File type validation by MIME type
- Sanitized filenames
- Parameterized queries (Sequelize)
- CORS restricted to frontend origin

---

## License

MIT
