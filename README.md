# StockAI — Inventory Management System

A modern, AI-powered inventory management system built with Next.js 16, Supabase, and Groq AI. Features role-based access control, real-time stock tracking, and intelligent insights.

## Features

### Core Inventory Management
- **Full CRUD** — Add, view, edit, and delete inventory items
- **Stock Adjustment** — Quick stock updates with full audit trail
- **Search & Filter** — Search by name/SKU/category, filter by status or category
- **Item Detail View** — Full item details with activity log

### AI Features (powered by Groq / Llama 3)
- **AI Category Suggestion** — Automatically suggests the best category for new items
- **AI Inventory Insights** — Health score, anomaly detection, trends, and optimization recommendations
- **AI Reorder Suggestions** — Smart reorder quantities and priority levels for low-stock items
- **Natural Language Search** — Search inventory using plain English queries

### Role-Based Access Control
| Feature | Admin | Manager | Viewer |
|---------|-------|---------|--------|
| View inventory | ✓ | ✓ | ✓ |
| Add / edit items | ✓ | ✓ | — |
| Delete items | ✓ | — | — |
| Adjust stock | ✓ | ✓ | — |
| View reports | ✓ | ✓ | — |
| Manage users | ✓ | — | — |
| AI insights | ✓ | ✓ | — |

### Reports & Analytics
- Category breakdown with visual progress bars
- Low stock alerts dashboard
- Activity logs with configurable period filter (7/30/90 days)
- CSV export of full inventory

## Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript
- **Styling**: Tailwind CSS v4
- **Database & Auth**: Supabase (PostgreSQL + Row Level Security)
- **AI**: Groq SDK with Llama 3.3-70b-versatile and Llama 3.1-8b-instant (free tier)
- **UI Components**: Radix UI primitives + class-variance-authority
- **Deployment**: Vercel

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/mohamadjaafar/inventory-management.git
cd inventory-management
npm install
```

### 2. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Run the SQL from `supabase/schema.sql` in the Supabase SQL Editor
3. Copy your project URL and API keys

### 3. Configure environment variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GROQ_API_KEY=your_groq_api_key
```

Get a free Groq API key at [console.groq.com](https://console.groq.com)

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Create your first admin user

1. Register an account via the app
2. In the Supabase SQL Editor, run:
```sql
UPDATE profiles SET role = 'admin' WHERE id = 'your-user-id';
```

## Deployment (Vercel)

1. Push to GitHub
2. Import project at [vercel.com](https://vercel.com)
3. Add environment variables in Vercel project settings
4. Deploy

## Database Schema

| Table | Description |
|-------|-------------|
| `profiles` | User profiles with roles (admin/manager/viewer) |
| `inventory_items` | All inventory items with full metadata |
| `inventory_logs` | Audit trail for all stock changes |

## AI API Endpoints

| Endpoint | Description | Model |
|----------|-------------|-------|
| `POST /api/ai/suggest-category` | Suggest category from item name | Llama 3.1-8b |
| `POST /api/ai/insights` | Inventory health analysis | Llama 3.3-70b |
| `POST /api/ai/reorder-suggestions` | Smart reorder recommendations | Llama 3.3-70b |
| `POST /api/ai/search` | Natural language inventory search | Llama 3.1-8b |

## Project Structure

```
app/
├── (dashboard)/
│   ├── dashboard/        — Overview stats and alerts
│   ├── inventory/        — Item list with search/filter
│   │   ├── new/          — Add new item (with AI category suggestion)
│   │   └── [id]/         — Item detail + quick stock adjust
│   │       └── edit/     — Edit item form
│   ├── ai-insights/      — AI analysis dashboard
│   ├── reports/          — Analytics and CSV export
│   ├── users/            — User role management (admin only)
│   └── profile/          — User profile settings
├── api/ai/               — AI API routes (Groq)
├── login/                — Email/password authentication
└── register/             — New user registration
components/
├── inventory/ItemForm.tsx — Shared item create/edit form
├── layout/Sidebar.tsx     — Role-aware navigation sidebar
├── layout/Navbar.tsx      — Top navigation with user menu
└── ui/                    — Reusable UI components
supabase/
└── schema.sql             — Full database schema with RLS policies
```
