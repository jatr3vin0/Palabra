# Builder A requests

- QuestApp.tsx owns the fallback prompt. Use T.shootWord for shooter IDs when the existing prompt has no text. Preserve picture and sound staging. The game API cannot change that fallback independently.
- Please expose Session.level on GameCtx. Games currently use the session speed and goal ramps.
