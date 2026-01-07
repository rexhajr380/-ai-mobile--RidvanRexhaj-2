# Budget Manager - Architecture Guide

This document explains how the Budget Manager app is structured, how the different parts connect, and how data flows through the system.

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                           USER DEVICE                                │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                    Expo Go / Mobile App                      │    │
│  │  (React Native + Expo)                                       │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
                                   │
                                   │ HTTP/HTTPS
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                           REPLIT                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                    Express Server (Port 5000)                │    │
│  │  - Serves landing page                                       │    │
│  │  - API endpoints for AI insights                             │    │
│  │  - Server-side Supabase operations                           │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                    Expo Dev Server (Port 8081)               │    │
│  │  - Bundles JavaScript for the mobile app                     │    │
│  │  - Hot module reloading                                      │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
                                   │
                                   │ HTTPS
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                           SUPABASE                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐   │
│  │  PostgreSQL  │  │   Auth       │  │   Storage                │   │
│  │  Database    │  │   Service    │  │   (Profile Images)       │   │
│  └──────────────┘  └──────────────┘  └──────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

## Directory Structure

```
budget-manager/
├── client/                      # React Native / Expo frontend
│   ├── App.tsx                  # Main app entry point
│   ├── components/              # Reusable UI components
│   │   ├── Button.tsx           # Custom button component
│   │   ├── Card.tsx             # Glass-effect card component
│   │   ├── CategoryCard.tsx     # Category display for dashboard
│   │   ├── CategoryChip.tsx     # Category selection chips
│   │   ├── ErrorBoundary.tsx    # App crash handler
│   │   ├── ExpenseCard.tsx      # Expense list item
│   │   ├── FloatingActionButton.tsx  # FAB for adding expenses
│   │   ├── HeaderTitle.tsx      # Custom header with app branding
│   │   ├── Input.tsx            # Styled text input
│   │   ├── KeyboardAwareScrollViewCompat.tsx  # Keyboard handling
│   │   ├── SpendingBreakdownCard.tsx  # Category spending chart
│   │   ├── ThemedText.tsx       # Themed text component
│   │   ├── ThemedView.tsx       # Themed view component
│   │   └── TotalSpentCard.tsx   # Monthly total display
│   │
│   ├── constants/
│   │   └── theme.ts             # Colors, spacing, typography
│   │
│   ├── context/
│   │   ├── AuthContext.tsx      # Authentication state & functions
│   │   └── DataContext.tsx      # Expenses, categories, recurring data
│   │
│   ├── hooks/
│   │   ├── useScreenOptions.ts  # Navigation header configuration
│   │   └── useTheme.ts          # Theme hook
│   │
│   ├── lib/
│   │   ├── notifications.ts     # Push notification service
│   │   ├── query-client.ts      # TanStack Query setup
│   │   └── supabase.ts          # Supabase client configuration
│   │
│   ├── navigation/
│   │   ├── MainTabNavigator.tsx # Bottom tab navigation
│   │   └── RootStackNavigator.tsx  # Root stack with auth flow
│   │
│   └── screens/
│       ├── AddExpenseScreen.tsx # Add/edit expense form
│       ├── AuthScreen.tsx       # Login/signup screen
│       ├── DashboardScreen.tsx  # Home screen with summary
│       ├── ExpenseMapScreen.tsx # Map view of expenses
│       ├── ExpensesScreen.tsx   # Full expense list
│       ├── InsightsScreen.tsx   # AI-powered insights
│       ├── RecurringExpensesScreen.tsx  # Manage recurring expenses
│       └── SettingsScreen.tsx   # User settings & profile
│
├── server/                      # Express backend
│   ├── index.ts                 # Server entry point
│   ├── routes.ts                # API route definitions
│   └── templates/
│       └── landing-page.html    # Public landing page
│
├── scripts/                     # Build & deployment scripts
│   └── ...                      # (Do not modify)
│
├── app.json                     # Expo configuration
├── package.json                 # Dependencies
├── supabase-schema.sql          # Database schema
├── tsconfig.json                # TypeScript configuration
└── design_guidelines.md         # UI design system
```

## Data Flow

### Authentication Flow

```
User opens app
       │
       ▼
┌──────────────────┐
│ Check Supabase   │
│ Auth Session     │
└──────────────────┘
       │
       ├── Session exists ──────► Dashboard Screen
       │
       └── No session ──────────► Auth Screen
                                        │
                                        ▼
                                 Sign Up / Sign In
                                        │
                                        ▼
                                 Supabase Auth
                                        │
                                        ▼
                                 Create Profile
                                        │
                                        ▼
                                 Dashboard Screen
```

### Expense Creation Flow

```
User taps + button
       │
       ▼
┌──────────────────┐
│ AddExpenseScreen │
│ - Enter amount   │
│ - Select category│
│ - Add note       │
│ - Enable location│
└──────────────────┘
       │
       ▼
┌──────────────────┐
│ Get GPS coords   │──► expo-location
│ (if enabled)     │
└──────────────────┘
       │
       ▼
┌──────────────────┐
│ Insert expense   │──► Supabase Database
│ into database    │    (expenses table)
└──────────────────┘
       │
       ▼
┌──────────────────┐
│ Check budget     │──► If over threshold
│ threshold        │    send notification
└──────────────────┘
       │
       ▼
┌──────────────────┐
│ Refresh expense  │──► Update UI
│ list             │
└──────────────────┘
```

### Recurring Expense Processing

```
App loads / DataContext initializes
       │
       ▼
┌──────────────────┐
│ Fetch recurring  │──► Supabase Database
│ expenses         │    (recurring_expenses)
└──────────────────┘
       │
       ▼
┌──────────────────┐
│ Check each:      │
│ is_active = true │
│ next_date <= now │
└──────────────────┘
       │
       ▼
┌──────────────────┐
│ Create expense   │──► Supabase Database
│ from template    │    (expenses table)
└──────────────────┘
       │
       ▼
┌──────────────────┐
│ Update next_date │──► Based on frequency
│ for next cycle   │    (daily/weekly/etc)
└──────────────────┘
```

## Database Schema

### Tables

| Table | Purpose |
|-------|---------|
| `profiles` | User profile data, settings, preferences |
| `categories` | Expense categories (Food, Transport, etc.) |
| `expenses` | Individual expense records |
| `recurring_expenses` | Templates for automatic expenses |

### Row Level Security (RLS)

All tables have RLS enabled. Users can only:
- **SELECT** their own data (where `user_id = auth.uid()`)
- **INSERT** data with their own user_id
- **UPDATE** their own data
- **DELETE** their own data

## Key Technologies

### Frontend (client/)

| Technology | Purpose |
|------------|---------|
| React Native | Cross-platform mobile development |
| Expo | Development tools, native APIs |
| React Navigation | Screen navigation |
| TanStack Query | Server state management |
| expo-location | GPS and location services |
| expo-notifications | Push notifications |
| react-native-maps | Interactive maps |

### Backend (server/)

| Technology | Purpose |
|------------|---------|
| Express.js | HTTP server |
| TypeScript | Type safety |
| Supabase JS | Database client |
| OpenAI (via Replit) | AI insights |

### External Services

| Service | Purpose |
|---------|---------|
| Supabase | Database, Auth, Storage |
| Replit | Hosting, deployment |
| OpenAI (Replit AI) | Spending insights |

## Environment Variables

| Variable | Used By | Purpose |
|----------|---------|---------|
| `EXPO_PUBLIC_SUPABASE_URL` | Client | Supabase API endpoint |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Client | Public API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Admin operations |
| `EXPO_PUBLIC_DOMAIN` | Client | API base URL |

## Deployment

### Development (Replit)

1. Express server runs on port 5000
2. Expo dev server runs on port 8081
3. Both start with `npm run dev`

### Production (Replit Deployments)

1. Static Expo bundle is pre-built
2. Express serves the bundle and API
3. Users access via Expo Go or published app

## File Relationships

```
App.tsx
    │
    ├── AuthContext (authentication state)
    │       │
    │       └── supabase.ts (Supabase client)
    │
    ├── DataContext (app data)
    │       │
    │       ├── Expenses CRUD
    │       ├── Categories
    │       ├── Recurring expenses
    │       └── Budget alerts
    │
    └── RootStackNavigator
            │
            ├── AuthScreen
            │
            └── MainTabNavigator
                    │
                    ├── DashboardScreen
                    ├── ExpensesScreen
                    ├── InsightsScreen
                    └── SettingsScreen
                            │
                            └── RecurringExpensesScreen
```

## Security Considerations

1. **API Keys** - Stored as Replit Secrets, never in code
2. **Row Level Security** - Database enforces user isolation
3. **Auth Tokens** - Managed by Supabase, stored securely
4. **Service Role Key** - Only used server-side, never exposed to client
