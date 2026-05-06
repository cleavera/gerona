import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

function findComponentFiles(dir: string): string[] {
    const files: string[] = [];
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) {
            files.push(...findComponentFiles(full));
        } else if (entry.endsWith('.ts')) {
            files.push(full);
        }
    }
    return files;
}

function getExpectedComponents(): string[] {
    const componentDir = join(process.cwd(), 'src', 'components');
    const tagNames: string[] = [];
    for (const file of findComponentFiles(componentDir)) {
        const content = readFileSync(file, 'utf-8');
        for (const match of content.matchAll(/customElements\.define\(['"]([^'"]+)['"]/g)) {
            tagNames.push(match[1]);
        }
    }
    return tagNames;
}

describe('component registration', () => {
    before(async () => {
        await $('unlock-form').waitForExist({ timeout: 15000 });
    });

    it('registers all custom elements defined in src/components', async () => {
        const expected = getExpectedComponents();
        expect(expected.length).toBeGreaterThan(0);

        const unregistered = await browser.execute((tags: string[]) => {
            return tags.filter(tag => !customElements.get(tag));
        }, expected);

        expect(unregistered).toHaveLength(0);
    });
});
