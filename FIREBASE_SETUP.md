# Ever in Draft Firebase and deployment checklist (founder action required)

This branch does not deploy anything and does not change production data.

## Before merging or deploying

1. In Vercel project settings, remove `VITE_USE_MOCK_FIREBASE` or set it to
   `false`. Production builds now ignore mock mode, but the setting should
   still be truthful. Redeploy only after separate founder approval.
2. In Firebase Console for project `growth-os-c892b`, confirm Email/Password
   and Google sign-in providers are enabled, and add the production domain
   to Authentication authorised domains.
3. Deploy `firestore.rules` from this branch to that project (Firebase
   Console Firestore Rules, or Firebase CLI `firebase deploy --only
   firestore:rules` after confirming the selected project). The rules now
   cover `daily_logs`, `subgoals`, and `tasks`, and allow owners to erase
   their own wheel, XP, and consent records during account deletion.
4. Create two disposable staging/test accounts. Verify each account sees
   only its own goals, check-ins, wheel ratings, and letters; export one
   account and confirm it contains only that account; delete one disposable
   account and confirm its records and login are gone.
5. Existing production users were on browser-local mock data. That data does
   not migrate automatically to Firebase. Do not promise migration. If beta
   testers have local entries they care about, ask them to export or copy
   them before the real-backend deploy, or plan a separate explicit import.
6. Restrict Firebase project access to the smallest possible set of people.
   Ever in Draft is not end-to-end encrypted, and the privacy policy now says so.

## Data model notes

- Wheel ratings save as new `wheel_scores` snapshots with nullable ratings.
  Unrated dimensions stay null and are excluded from the average.
- Check-ins save `localDateKey` in the user's local timezone. Streaks are
  derived from distinct local check-in dates; cumulative check-ins remain.
- Mood is nullable and optional. Existing mood values are not deleted.
- Legacy goals with status `in-progress` remain visible alongside `active`.
