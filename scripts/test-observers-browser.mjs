import { runBrowserChecks } from './browser-checks.mjs';

await runBrowserChecks({ fixture: 'tests/browser/observers.html', label: 'observer' });
