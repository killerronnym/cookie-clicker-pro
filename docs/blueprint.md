# **App Name**: CookieTap Tycoon

## Core Features:

- Clicker Core Mechanic: Users click a central graphic (e.g., a cookie) to earn points. Each click adds +1 to the score with a visual animation.
- Score and Production Display: Clearly displays the current score and the 'points per second' (CPS) earned from automatic generators.
- Upgrade Shop: An interactive interface allowing users to browse and purchase upgrades (e.g., Cursor, Oven, Factory) using their accumulated points, which increase their CPS.
- Automatic Point Generation: Implements an idle mechanic where points are automatically generated over time based on purchased upgrades (CPS).
- User Progress Persistence: Saves and loads individual user game progress, including score, CPS, purchased upgrades, and last login timestamp, using Telegram's user ID as the key.
- Offline Progress Calculation: When the user reopens the app, calculates and applies points accumulated since their last session based on their CPS and the elapsed time.
- Telegram WebApp Integration: Initializes the Telegram WebApp SDK, expands the app to fullscreen using expand(), utilizes the MainButton for primary actions, and retrieves essential Telegram user data (user.id, user.username, user.first_name).

## Style Guidelines:

- Light color scheme to evoke a playful and engaging atmosphere, reminiscent of baking and casual gaming.
- Primary color: A warm and inviting orange-gold (#EB9947), suggesting the golden brown of a freshly baked cookie.
- Background color: A very light, creamy peach (#F5F2F0), providing a soft canvas that complements the primary color without distraction.
- Accent color: A vibrant yellow (#FAF90D) for calls-to-action, highlight elements, and success feedback, adding an energetic contrast.
- Body and headline font: 'Inter', a modern sans-serif that is clean, highly readable, and versatile for various UI elements, ensuring clarity across devices.
- Use friendly, illustrative icons for upgrades and interface elements. The main clickable object should be a prominent and inviting graphic, like a stylized cookie.
- Mobile-first, responsive design with clear, distinct sections for the main click area, score display, and upgrade shop. Use adequate spacing for touch-based interactions.
- Implement subtle yet satisfying visual feedback on clicks, smooth transitions for menu/shop interactions, and a gentle accumulation animation for points.