import { runBrowserChecks } from './browser-checks.mjs';

await runBrowserChecks({ fixture: 'tests/browser/forms.html', label: 'form' });
