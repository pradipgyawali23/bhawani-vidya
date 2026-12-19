# Frontend organization

The source is organized by feature, with shared components, global styles, API services, translations and theme in separate folders. Existing component implementations, CSS, public assets, API contracts and test scripts are retained. Only relative imports and the HTML entry path were changed.

## Run in the original project

Keep this frontend directory beside the original backend and local-settings.json. The existing Vite configuration reads that parent settings file for ports and API proxy configuration.

```powershell
cd frontend
npm ci
npm run dev
```

Build: `npm run build`. Lint: `npm run lint`. Existing integration tests require the original project environment and browser dependencies.

Generated dist and node_modules are excluded; regenerate them using npm. All 103 relative source imports were checked for resolution. Full build and browser tests were not run in the original project environment.
