import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const cssUrl = new URL('./App.css', import.meta.url);

describe('mobile expense split controls', () => {
  it('keeps split options left-aligned in a compact row at 390px', async () => {
    const css = await readFile(cssUrl, 'utf8');
    const mobileRules = css.match(/@media \(max-width: 440px\) \{([\s\S]*?)\n\}/)?.[1];

    expect(mobileRules).toBeTruthy();
    expect(mobileRules).toMatch(/\.split-choice\s*\{[^}]*flex-direction:\s*row/);
    expect(mobileRules).toMatch(/\.split-choice\s*\{[^}]*flex-wrap:\s*wrap/);
    expect(mobileRules).toMatch(/\.split-choice\s*\{[^}]*justify-content:\s*flex-start/);
    expect(mobileRules).toMatch(/\.split-choice\s*\{[^}]*gap:\s*6px 12px/);
    expect(mobileRules).toMatch(/\.member-checks\s*\{[^}]*justify-content:\s*flex-start/);
    expect(mobileRules).toMatch(/\.check-pill\s*\{[^}]*flex:\s*0 0 auto/);
  });
});
