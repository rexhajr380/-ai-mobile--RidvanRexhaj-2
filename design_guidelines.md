# Budget Spender Manager - Design Guidelines

## Authentication Architecture

**Auth Required**: YES
- Use Supabase email/password authentication
- Include Apple Sign-In for iOS compliance
- Optional: Add Google Sign-In for broader compatibility

**Auth Screens**:
1. **Welcome Screen** (first launch only)
   - App logo/icon
   - Brief value proposition (1-2 lines)
   - "Sign In" and "Sign Up" buttons
2. **Sign Up Screen**
   - Email input
   - Password input (with show/hide toggle)
   - "Create Account" button
   - Link to "Already have an account? Sign In"
   - Privacy policy & terms (placeholder links)
3. **Sign In Screen**
   - Email input
   - Password input (with show/hide toggle)
   - "Forgot Password?" link
   - "Sign In" button
   - Link to "Don't have an account? Sign Up"

## Navigation Architecture

**Root Navigation**: Tab Navigation (4 tabs)
- Dashboard (Home icon)
- Expenses (List icon)
- Categories (Tag icon)
- Settings (Gear icon)

**Floating Action Button**: Positioned above bottom tab bar
- Primary action: "Add Expense"
- Appears on Dashboard and Expenses tabs only
- Opens modal expense creation form

## Screen Specifications

### 1. Dashboard Screen
**Purpose**: Monthly spending overview and insights

**Layout**:
- Header: Transparent, custom header
  - Title: Current month name (e.g., "January 2024")
  - Right button: Calendar icon (month selector)
- Scrollable content area
- Safe area insets: top = headerHeight + 24px, bottom = tabBarHeight + 24px

**Components**:
- Total Spent Card (large, prominent)
  - Large amount display
  - Month-to-date label
  - Subtle gradient background
- Spending Breakdown Section
  - Category cards in a grid (2 columns)
  - Each card shows: category icon, name, amount, percentage bar
- Recent Transactions List (5 most recent)
  - Small expense cards

### 2. Expenses Screen
**Purpose**: View, search, and manage all expenses

**Layout**:
- Header: Default navigation header with search
  - Title: "Expenses"
  - Right button: Filter icon
  - Search bar (collapsible)
- List view (FlatList)
- Safe area insets: top = 0, bottom = tabBarHeight + 24px

**Components**:
- Expense list items with swipe actions
  - Left swipe: Edit (blue)
  - Right swipe: Delete (red)
- Each item displays: category icon, description, amount, date
- Group by date sections ("Today", "Yesterday", date headers)
- Empty state: Friendly illustration + "No expenses yet"

### 3. Add/Edit Expense Modal
**Purpose**: Create or update expense entry

**Layout**:
- Native modal (slides up from bottom)
- Header: Default navigation header
  - Left: "Cancel" button
  - Title: "Add Expense" or "Edit Expense"
  - Right: "Save" button (enabled when valid)
- Scrollable form
- Safe area insets: top = 0, bottom = insets.bottom + 24px

**Form Fields**:
- Amount input (large, numeric keyboard, currency symbol)
- Category selector (custom picker with icons)
- Date picker (default to today)
- Note input (optional, multi-line)

### 4. Categories Screen
**Purpose**: Manage expense categories

**Layout**:
- Header: Default navigation header
  - Title: "Categories"
  - Right button: "+" icon (add category)
- List view
- Safe area insets: top = 0, bottom = tabBarHeight + 24px

**Components**:
- Category cards (draggable for reordering)
- Each card: icon, name, color indicator, edit button
- Default categories (non-deletable): Food, Transport, Entertainment, Shopping, Bills, Health, Other
- Custom categories (user-created, deletable)

### 5. Settings Screen
**Purpose**: App preferences and account management

**Layout**:
- Header: Default navigation header
  - Title: "Settings"
- Scrollable content
- Safe area insets: top = 0, bottom = tabBarHeight + 24px

**Sections**:
1. Profile
   - Avatar (user initials or icon)
   - Email display
2. Preferences
   - Currency selector
   - Theme toggle (Light/Dark/System)
   - Notification preferences
3. Data
   - Export data
   - Clear all data (confirmation required)
4. Account
   - Change password
   - Log out (confirmation alert)
   - Delete account (nested, double confirmation)

## Design System

### Color Palette
- **Primary**: #10B981 (Green - represents money/growth)
- **Danger**: #EF4444 (Red - for expenses/delete)
- **Warning**: #F59E0B (Orange - for warnings)
- **Success**: #10B981 (Green - matches primary)
- **Background**: #FFFFFF (Light), #121212 (Dark)
- **Surface**: #F9FAFB (Light), #1E1E1E (Dark)
- **Text Primary**: #111827 (Light), #F9FAFB (Dark)
- **Text Secondary**: #6B7280 (Light), #9CA3AF (Dark)
- **Border**: #E5E7EB (Light), #374151 (Dark)

### Typography
- **Header 1**: 32px, Bold (Dashboard totals)
- **Header 2**: 24px, Semibold (Section titles)
- **Header 3**: 18px, Semibold (Card headers)
- **Body**: 16px, Regular (Default text)
- **Caption**: 14px, Regular (Labels, secondary info)
- **Small**: 12px, Regular (Timestamps)

### Spacing Scale
- xs: 4px
- sm: 8px
- md: 12px
- lg: 16px
- xl: 24px
- 2xl: 32px

### Component Specifications

**Floating Action Button**:
- Size: 56x56px circle
- Position: Bottom right, 16px from edge
- Icon: Plus symbol (white)
- Background: Primary color with gradient
- Shadow: width 0, height 4, opacity 0.15, radius 8
- Animation: Scale up on press (0.95x)

**Expense Card**:
- Height: 72px
- Padding: 16px
- Background: Surface color
- Border radius: 12px
- Pressable with scale feedback (0.98x)
- No shadow (flat design)

**Category Chip**:
- Height: 32px
- Padding: 8px 12px
- Border radius: 16px (pill shape)
- Icon + text layout
- Category color as background (10% opacity)
- Category color as text/icon

**Input Fields**:
- Height: 48px
- Padding: 12px 16px
- Border radius: 8px
- Border: 1px solid Border color
- Focus state: 2px solid Primary color

**Buttons**:
- Primary: Filled with Primary color, white text
- Secondary: Outlined with Primary color, Primary text
- Tertiary: Text-only, Primary text
- Height: 48px, border radius: 8px
- Press feedback: Opacity 0.7

### Visual Design
- Use Feather icons from @expo/vector-icons
- No emojis
- Minimal shadows (only on FAB)
- Prefer flat, card-based layouts
- Use subtle borders instead of heavy shadows
- Category icons: Use standard icons (ShoppingCart, Coffee, Car, Film, CreditCard, Heart, MoreHorizontal)

### Interaction Design
- All touchable elements: Scale to 0.98x on press
- Swipe gestures on expense items for quick actions
- Pull-to-refresh on Expenses list
- Haptic feedback on important actions (delete, save)
- Loading states: Spinner centered on screen
- Error states: Toast notifications at top
- Success states: Brief toast with checkmark

### Accessibility
- Minimum touch target: 44x44px
- Color contrast ratio: 4.5:1 minimum
- Support for system font scaling
- Screen reader labels on all interactive elements
- Keyboard navigation support for form inputs
- Clear focus indicators (2px outline)