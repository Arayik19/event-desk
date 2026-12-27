## Folder structure (apps/web/src)

The site follows these layers. The API (`apps/api/src`) has one folder per NestJS area instead: `requests/`, `health/`, `database/`, `common/`.

Code goes in one of three layers: routes, features, or shared folders.

```
src/
├── app/          Next.js files only: pages, layout, error, loading, global CSS
├── routes/       one folder per page, the entry point for that page
├── features/     one folder per feature, holds the main logic
├── components/   project-wide reusable components
├── hooks/        project-wide reusable hooks
├── types/        project-wide types
├── utils/        project-wide utils
└── constants/    project-wide constants
```

Create a shared folder when its first file arrives. Git does not keep empty folders.

Name files and folders in kebab-case (`request-row.tsx`, `use-theme.ts`). Import across folders with the `@/` alias (`@/features/inbox`) and inside a folder with relative paths (`./request-row`).

### 1. `app/` only wires routes

Files in `app/` are the ones Next.js looks for. A `page.tsx` imports its route from `routes/` and exports it as default. `layout.tsx` holds the page frame shared by every route. Nothing else goes in `app/`.

### 2. `routes/<route>/` is the page's entry point

- Owns data: loading, saving, API calls and session state (for example `routes/inbox/fetch-samples.ts`).
- Owns the page frame: the page heading and the section that wraps it.
- Composes features and passes them data and callbacks through props.
- Exports the page from `index.ts` as a named `<Name>Route`.

### 3. `features/<feature>/` holds the main logic

- One folder per feature. A route can use many features.
- Anything only this feature needs lives inside it: `components/`, `hooks/`, `utils/`, `types.ts`, `constants.ts`.
- `index.ts` is the feature's only public entry. Import `@/features/inbox`, never `@/features/inbox/components/...`.
- A feature imports from shared folders and packages only, never from another feature or a route.
- Features do not load or save data. They get it from the route (or, for `site-shell`, from `app/`).

### 4. Shared folders are for code used in two or more places

Move code up to `components/`, `hooks/`, `types/`, `utils/` or `constants/` once a second route or feature needs it. Until then it stays in the feature.

### Correct

```
routes/inbox/inbox-route.tsx    imports @/features/inbox
features/inbox/index.ts            export {RequestList} from './components/request-list'
features/compose/components/text-field.tsx   only the compose feature uses it
utils/format-date.ts                  used by several features
```

### Wrong

```
app/page.tsx                          full page code in the app folder
features/inbox/...                 imports @/features/compose or @/routes/inbox
routes/inbox/inbox-route.tsx    imports @/features/inbox/components/request-row
components/request-row.tsx              only used by one feature
```
