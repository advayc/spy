# Spy

- The Expo Router app lives in `app/`. Both games share components in `components/`, rules and migrations in `lib/`, and a Zustand store in `stores/game-store.ts`.
- Keep the bundled libraries in `data/`. Each card needs a stable ID. Preserve the legacy import path when editing IDs or saved data. Include a short migration note in the PR for changes to persisted state.
- Keep private deals and votes out of persistent state. Treat hidden cards and unsupported native modules carefully when testing.
- Change native settings in `app.json` or a config plugin. Expo prebuild generates `ios/` and `android/`. The `website` and `tests` gitlinks point at separate repositories.
- Use `npm ci`, `npm run check` and `npm run test:ui`. For manual testing use `npm run web`, `npm run ios` or `npm run android`. See the README for Playwright and Simulator setup.
