# My Tasks

A personal task list built with Vue 3, Vuetify, Pinia and Firebase. Sign in with email and password to add, edit, complete, star or delete tasks. Search works within the current filter, and Firestore streams changes in newest-first order.

## Plan your day

- Add an optional due date and choose normal or high priority. Edit a task to change its priority or clear its date.
- **Today** shows unfinished tasks due today and overdue tasks, earliest first. The cutoff follows the browser's local calendar and refreshes every minute.
- **Open** shows unfinished tasks. **High priority** shows unfinished high-priority tasks. Favorites and search work across both old and new records.
- Older tasks without planning fields stay undated and normal priority. The app writes no bulk migration. Dates use YYYY-MM-DD strings, with null for an unset date. Priority uses `normal` or `high`. Completion and favorite toggles update only their own fields.
- Before connecting to a backend, check that owner-only rules allow and validate the optional fields, including older records without them. No reminders or external calendars are required.

## Local setup

Use Node.js 24 with npm 11. The reference environment is Windows x64 with Node.js 24.15.0 and npm 11.12.1. The locked dependencies declare a minimum of Node 16, and the test instructions assume Node 18 or newer. Other Node versions have not been verified for the full workflow.

Vite uses Dart Sass (the `sass` package, locked to 1.57.1). Node Sass is unnecessary. Its name appears only in optional peer metadata for `sass-loader`. Keep optional packages enabled so esbuild can use the platform binary supplied by npm.

1. Use a separate Firebase web app for development. Enable Email/Password authentication, Cloud Firestore and Realtime Database.
2. Replace the existing web configuration in `src/firebase.js` with your development project's client configuration, including its database URL. The checked-in configuration points to an existing backend. Never put service account keys in browser code.
3. Review and test the local rules before entering personal data. The files in this repository do not change any running backend. Client routing alone cannot enforce access.
4. Run `npm ci` from the repository root with lifecycle scripts enabled. After configuring the development backend, run `npm run dev` and open the local URL printed by Vite.

| Service | Path | Data |
| --- | --- | --- |
| Firestore | `USER/{uid}/TODOS/{taskId}` | Task text, completion, favorite status, creation time in milliseconds, optional `dueDate` and `priority` |
| Realtime Database | `user/{uid}` | First and last names, phone number and optional photo as a data URL |

The language selector remembers English or Hindi in local storage. Account and task controls use the same translation catalogs. Profile photos accept JPEG, PNG or WebP up to 1 MiB.

## Bundle and translation maintenance

The sign-in page loads Firebase Authentication first. The task view loads on navigation, and registration loads Realtime Database when it saves a profile. Firestore stays out of the initial sign-in bundle.

Keep the English and Hindi JSON keys in sync. Messages are plain text with named placeholders such as `{task}`, `{done}` and `{total}`. Vue renders the translated text without compiling catalog strings as JavaScript. The formatter does not implement plural expressions or HTML.

The npm override for `magic-string@0.25.9` maps its old codec dependency to `@jridgewell/sourcemap-codec`. Revisit this override when upgrading Vue's compiler.

## Hosting and access

Use a history fallback to `index.html` for deep links such as `/todoview/:id`. This tree contains no deploy command or hosting workflow. Check external hosting integrations before publishing. Crowdin configuration maps translation files only.

## Database rules

`firebase.json` links two local policies. Each permits client access only when the authenticated UID matches the owner in the path. There are no public grants or parent-level profile listings. Owner deletes are allowed. These rules do not constrain privileged server SDKs.

- `firestore.rules` permits task reads and lists under the owner's collection. Writes require nonblank text up to 4,096 characters, boolean completion and favorite flags, and a nonnegative integer creation time that cannot be changed. Priority and due date may be absent on older tasks. Rules check date format and month/day ranges. The app checks actual calendar dates.
- `database.rules.json` permits owner access to one profile. First and last names are strings of at most 128 characters each, and phone numbers are strings of at most 64. Empty strings are allowed. The optional image must be empty or have a permitted data URL prefix and fit the encoded length cap. This does not verify image contents.

Both policies reject unknown fields. Before applying them to an existing project, compare all paths with the current policies and check for records that exceed these limits or lack required fields. Such records may remain readable to the owner but fail updates. Unrelated paths would lose client access if these files replaced broader policies.

### Offline verification

Run `node --test tests/domain.test.mjs tests/rules.static.test.mjs` for application and structural checks. These checks do not compile or execute Firebase rules.

With Java, the Firebase CLI and both emulator binaries already installed locally, use a disposable demo project from this directory. The tests use the existing Firebase client SDK with synthetic identities and hardcoded loopback endpoints. They do not load `src/firebase.js`.

```sh
firebase emulators:exec --project demo-my-tasks --only firestore,database "node --test tests/rules.emulator.test.mjs"
```

Require both integration tests to pass with zero skips. They skip when the expected emulator host variables are absent. The cases cover owner access, unauthenticated and cross-account denials, invalid fields, parent reads, and mixed-owner atomic writes. Avoid starting the CLI offline if its emulator binaries are missing, since it may attempt to download them.

## Checks

- `node --test tests/domain.test.mjs` runs route, listener, translation, date, priority and filter tests with Node's built-in test runner on Node 18 or newer. No Firebase connection is required.
- `npm run build` produces the Vite build. Use `npm run preview` to inspect it locally.
- `npm run lint` applies ESLint fixes and can change files.

For a manual check with disposable accounts, add and star a task, search for it, edit it and mark it complete. Refresh the task URL and confirm the list returns. Sign out, open the same URL and confirm it returns to sign-in. Sign in as a second user and confirm the first account's tasks stay hidden. Verify backend rules separately.
