# Budget Manager

A mobile-first budget and expense tracking application built with React Native and Expo.

## Overview

Budget Manager helps users track their spending by category, view monthly summaries, and manage their finances effectively. The app uses Supabase for authentication and data persistence.

## Tech Stack

- **Frontend**: React Native with Expo
- **Backend**: Express.js (API server)
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **Authentication**: Supabase Auth (email/password)
- **State Management**: React Context + TanStack React Query

## Project Structure

```
client/
├── App.tsx                 # Main app entry point
├── components/             # Reusable UI components
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── CategoryCard.tsx
│   ├── CategoryChip.tsx
│   ├── ErrorBoundary.tsx
│   ├── ExpenseCard.tsx
│   ├── FloatingActionButton.tsx
│   ├── HeaderTitle.tsx
│   ├── Input.tsx
│   ├── SpendingBreakdownCard.tsx
│   ├── ThemedText.tsx
│   ├── ThemedView.tsx
│   └── TotalSpentCard.tsx
├── constants/
│   └── theme.ts            # Design tokens (colors, spacing, typography)
├── context/
│   ├── AuthContext.tsx     # Authentication state
│   └── DataContext.tsx     # Expenses and categories data
├── hooks/                  # Custom React hooks
├── lib/
│   ├── notifications.ts    # Push notification service
│   ├── query-client.ts     # TanStack Query setup
│   └── supabase.ts         # Supabase client configuration
├── navigation/
│   ├── MainTabNavigator.tsx
│   └── RootStackNavigator.tsx
└── screens/
    ├── AddExpenseScreen.tsx
    ├── AuthScreen.tsx
    ├── DashboardScreen.tsx
    ├── ExpenseMapScreen.tsx  # Map view of location-tagged expenses
    ├── ExpensesScreen.tsx
    ├── InsightsScreen.tsx    # AI-powered spending insights
    └── SettingsScreen.tsx

server/
├── index.ts               # Express server entry
├── routes.ts              # API routes
└── templates/
    └── landing-page.html  # Web landing page
```

## Features

- **Authentication**: Email/password sign up and sign in
- **Dashboard**: Monthly spending summary with category breakdown
- **Expenses**: Full CRUD operations for expense entries (create, read, update, delete)
- **AI Insights**: AI-powered spending analysis and personalized budget advice (uses Replit AI Integrations)
- **Profile**: User profiles with avatar image upload (stored in Supabase Storage)
- **Settings**: Account management, budget settings, currency preferences, and logout
- **Budget Alerts**: Push notifications when spending reaches a user-defined threshold (uses expo-notifications)
- **Location Tracking**: Pinpoint where expenses occurred with GPS coordinates and reverse geocoding (uses expo-location)
- **Expense Map**: View all location-tagged expenses on an interactive map (uses react-native-maps)

## Environment Variables

Required environment variables:

- `EXPO_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key (for server-side operations like avatar uploads)
- `EXPO_PUBLIC_DOMAIN`: The app domain (set automatically by Replit)

## Supabase Setup

1. Create a new Supabase project at https://supabase.com
2. Run the SQL schema in `supabase-schema.sql` in your Supabase SQL Editor
3. Add your Supabase URL, anon key, and service role key to the environment variables
4. Enable email authentication in Supabase Dashboard (optionally disable email confirmation for development)
5. Create a Storage bucket named `profile-images` with Public access enabled for avatar images

## Running the App

1. Start the Expo development server: The app runs on port 8081
2. Scan the QR code with Expo Go on your mobile device
3. Or use the web version at port 8081 (limited functionality)

## Design System

The app follows the iOS 26 liquid glass design language with:
- Primary color: #10B981 (Green - represents money/growth)
- Clean, card-based layouts
- Smooth spring animations
- Haptic feedback on important actions

## AI Integration

The app uses Replit AI Integrations for the spending insights feature. This provides OpenAI-compatible API access without requiring your own API key - charges are billed to your Replit credits. The AI analyzes your spending patterns and provides personalized budget advice.
