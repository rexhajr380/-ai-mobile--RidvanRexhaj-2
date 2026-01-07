# Budget Manager

A mobile-first budget and expense tracking application built with React Native and Expo.

## Features

- **Expense Tracking** - Log your daily spending with categories, notes, and optional location tagging
- **Dashboard** - View monthly spending summaries with visual breakdowns by category
- **AI Insights** - Get personalized spending analysis and budget advice powered by AI
- **Recurring Expenses** - Set up automatic expense entries for subscriptions and regular bills
- **Budget Alerts** - Receive push notifications when you reach your spending threshold
- **Location Tracking** - Tag expenses with GPS coordinates and view them on a map
- **Profile Management** - Upload a profile photo and customize your settings

## Getting Started

### Prerequisites

1. A [Supabase](https://supabase.com) account (free tier works)
2. A [Replit](https://replit.com) account
3. The Expo Go app on your mobile device (iOS or Android)

### Setting Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor in your Supabase dashboard
3. Copy the contents of `supabase-schema.sql` and run it to create all required tables
4. Go to Project Settings > API to find your project URL and keys

### Environment Variables

Add these secrets to your Replit project:

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anonymous/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key (for server operations) |

### Running the App

1. Click the "Run" button in Replit to start both the Express server and Expo dev server
2. Scan the QR code with Expo Go (Android) or the Camera app (iOS)
3. Create an account or sign in to start tracking your expenses

## How to Use

### Adding an Expense

1. Tap the **+** button on the Dashboard or Expenses tab
2. Enter the amount and select a category
3. Optionally add a note and enable location tagging
4. Tap **Save Expense**

### Viewing Your Spending

- **Dashboard** - See your total monthly spending and breakdown by category
- **Expenses** - Browse all your expenses with filters and search
- **Map** - View location-tagged expenses on an interactive map

### Setting Up Recurring Expenses

1. Go to **Settings** > **Recurring Expenses**
2. Tap the **+** button
3. Enter the amount, category, and frequency (daily/weekly/monthly/yearly)
4. Choose when the first expense should occur
5. Tap **Save**

The app automatically creates expenses based on your schedule.

### Budget Alerts

1. Go to **Settings**
2. Enable **Budget Alerts**
3. Set your **Monthly Budget** amount
4. Set your **Alert Threshold** percentage (e.g., 80%)

You'll receive a push notification when your spending reaches the threshold.

### AI Insights

1. Go to the **Insights** tab
2. Tap **Get AI Insights**
3. The AI will analyze your spending patterns and provide personalized advice

## Tips

- Use consistent categories to get better insights
- Enable location tracking to remember where you made purchases
- Set up recurring expenses for subscriptions to never forget them
- Check your insights regularly to stay on top of your budget

## Troubleshooting

### App won't load data
- Make sure you've run the SQL schema in Supabase
- Check that your environment variables are set correctly
- Verify your Supabase project is active

### Push notifications not working
- Notifications require a physical device (not web browser)
- Make sure you've granted notification permissions
- Some features require a development build instead of Expo Go

### Location not working
- Grant location permissions when prompted
- Location features work best on physical devices
- On web, location may have limited functionality

## Support

If you encounter issues, check the browser console (F12) for error messages or the Replit logs for server-side errors.
