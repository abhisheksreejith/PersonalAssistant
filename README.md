### PersonalAssistant — React Native + Expo (Mobile + Web)

A modern AI chat assistant demo with dynamic response types, robust polling for long‑running jobs, restart recovery, and a polished UI. Built once, runs on iOS/Android (Expo) and the web (React Native Web).

### Quick Start
- Prereqs: Node 18+, npm 9+, Expo CLI (optional)
- Install dependencies:
```bash
npm install
```
- Run on mobile (Expo Go):
```bash
npm run start
# then press i for iOS simulator, a for Android emulator, or scan the QR via Expo Go
```
- Run on web:
```bash
npm run web
```

### Project Scripts
- **start**: Launch Expo dev server (native + web)
- **android**: Open Android emulator via Expo
- **ios**: Open iOS simulator via Expo
- **web**: Open in the browser via Expo Web

### Tech Stack
- React Native (Expo)
- React (functional components + hooks)
- React Native Web (single codebase for web)
- TypeScript

### App Structure (key files)
- `index.ts`: Expo entry
- `src/App.tsx`: App root, `SafeAreaProvider`, status bar, mounts `ChatScreen`
- `src/feature/chat/screens/ChatScreen.tsx`: Main chat screen (header, list, input, state actions)
- `src/feature/chat/components/MessageList.tsx`: Virtualized list and auto‑scroll
- `src/feature/chat/components/MessageBubble.tsx`: User/assistant bubbles for text/image/data
- `src/feature/chat/components/MessageInput.tsx`: Composer with dynamic radius as it grows
- `src/feature/chat/state/chatTypes.ts`: Strongly typed state and entities
- `src/feature/chat/state/chatReducer.ts`: State transitions and rehydration
- `src/feature/chat/hooks/usePolling.ts`: Robust polling for long‑running jobs
- `src/feature/chat/state/chatPersistence.ts`: AsyncStorage persistence and rehydration
- `src/api/mockAsssistantApi.ts`: Mock backend with `postChat` and `pollJob`
- `src/theme.ts`: Central theme (colors, spacing, radii, shadows, typography)

### Features Implemented (mapped to assignment)
- **Core Chat Interface**
  - Clean chat UI with modern dark theme
  - Scrollable history with auto‑scroll to latest
  - Text input with send; disabled while waiting or jobs active
  - Loading/waiting states surfaced in header subtitle
  - Basic error display at the top
- **Mock Backend API**
  - `postChat(prompt)` returns one of:
    - Text (`ResponseType.Text`)
    - Image generation (`ResponseType.ImageGeneration`)
    - Data processing (`ResponseType.DataProcessing`)
  - `pollJob(jobId)` advances job status (`pending` → `in_progress` → `completed|failed`)
- **Advanced Response Handling**
  - Text: immediate assistant message
  - Image generation: placeholder “Generating image…”, polls until an image URL is returned
  - Data processing: “Processing…” with progress %, shows pretty‑printed result when done
- **Polling System**
  - Poll interval ~2.5s per job
  - Stops on complete/fail; cleans up timers on unmount
  - Errors handled; jobs marked failed; UI recovers (send button re‑enabled)
- **State Management**
  - Single reducer with explicit actions: send, start request, success/error, add/update/remove jobs, attach job results, rehydrate
  - Optimistic user messages (user message appears immediately)
  - Waiting state messages (e.g., “Assistant is typing…”)
- **Bonus: Restart Recovery**
  - On app start, state is rehydrated from AsyncStorage
  - If a job was in progress, polling resumes
  - If the mock backend was restarted and lost its in‑memory job, the app attempts recovery by recreating the job (using the stored original prompt) and reassigning the `jobId` on the existing message

### UI/UX Highlights
- Elevated header with avatar, title, and smart subtitle:
  - “Online”, “Assistant is typing…”, or “Processing…”
- Message bubbles:
  - User bubbles with soft shadow and vibrant primary color
  - Assistant bubbles on elevated surfaces with refined borders and typography
  - Image messages with smooth radii and placeholder state
  - Data messages rendered as readable JSON with code font
- Message input:
  - Pill form at small sizes, reduces corner radius when content grows to avoid “oval clipping”
  - Overflow clipping prevents text bleed at rounded corners

### How to Exercise Each Response Type
- Text: any prompt without the keywords below (e.g., “Hello”)
- Image generation: include `image`, `picture`, `photo`, `draw`, or `generate an image`
- Data processing: include `data`, `csv`, `table`, `analyz`, `sum`, `average`, `stats`, `statistics`

### Polling & Recovery Details
- Poll cadence: ~2500ms per active job
- Job states handled: `pending`, `in_progress`, `completed`, `failed`
- On network error during polling:
  - Job is marked `failed`, the assistant message placeholder is updated
  - Header/subtitle and send‑button state recover correctly
- Restart recovery:
  - State persisted: `messages`, `activeJobs`, `waitingForResponse`, `waitingMessage`
  - On load, jobs in `pending|in_progress` are picked up by `usePolling`
  - If backend returns “Job not found” (because it’s in‑memory and was reset), the app:
    - Recreates the job using the original prompt
    - Reassigns the assistant message’s `jobId` to the new value
    - Resumes polling for the recreated job

### Build and Web Export
- Development web:
```bash
npm run web
```
- Static export:
```bash
npx expo export --platform web
# outputs the static site to ./dist
```
- Serve the export locally (example):
```bash
npx serve dist -l 5173
# open http://localhost:5173
```

### Design Decisions
- **Single reducer for clarity**: Easy to trace state mutations and ensure correctness for polling and job updates.
- **AsyncStorage persistence**: Minimal dependency, restores UX state without a backend.
- **Job recreation on backend loss**: Mock backend is in‑memory by design; recreating jobs preserves UX after restarts.
- **Theming**: Centralized tokens for consistent, modern look across mobile and web.
- **UI performance**: `FlatList` for messages, content‑size callbacks for input growth, minimal shadow usage.

### Known Limitations
- The mock backend is in‑memory; refreshing the web page clears job storage on the backend side (app handles this by recreating jobs).
- No unit tests are included (timeboxed scope).
- File uploads are not implemented; data processing prompts are text‑only.



### Screenshots

Add screenshots to the `docs/screenshots` folder and they will render here.

- Mobile (iOS / Android)

    ![Mobile - Home](docs/generate_image.png)

    ![Mobile - Progress](docs/processing_progress.png)

    ![Mobile - Data](docs/processed_data.png)


- Web
  
    ![Web - Chat](docs/web.png)
