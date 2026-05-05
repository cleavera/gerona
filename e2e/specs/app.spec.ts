// Tests run sequentially and build on each other — this is intentional for a
// desktop app e2e suite where restarting between each test is expensive.
// Suite 1 (first session) must complete before Suite 2 (after reload).

const MASTER_PASSWORD = 'correct-horse-battery-staple';
const WRONG_PASSWORD = 'this-is-the-wrong-password';

// Override window.alert so we can read messages without WebDriver alert APIs
// (WebKitGTK's alert() is not accessible via browser.getAlertText).
async function setupAlertCapture(): Promise<void> {
    await browser.execute(() => {
        (window as any).__pendingAlert = null;
        window.alert = (msg: string) => { (window as any).__pendingAlert = msg; };
    });
}

async function waitForAlert(timeout = 15000): Promise<string> {
    await browser.waitUntil(
        () => browser.execute(() => (window as any).__pendingAlert !== null),
        { timeout, interval: 200, timeoutMsg: 'Timed out waiting for alert dialog' },
    );
    return browser.execute(() => {
        const msg = (window as any).__pendingAlert as string;
        (window as any).__pendingAlert = null;
        return msg;
    });
}

async function unlock(password: string): Promise<void> {
    await browser.execute((p: string) => {
        (document.getElementById('master-password') as HTMLInputElement).value = p;
        (document.getElementById('load-passwords') as HTMLButtonElement).click();
    }, password);
}

async function addPassword(site: string, username: string, password: string, description = ''): Promise<void> {
    // Dispatch the password-added event directly — avoids nested shadow DOM access
    // and matches exactly what password-add does internally.
    await browser.execute((s: string, u: string, p: string, d: string) => {
        const add = document.querySelector('password-add')!;
        add.dispatchEvent(new CustomEvent('password-added', {
            bubbles: true,
            composed: true,
            detail: { site: s, username: u, password: p, description: d },
        }));
    }, site, username, password, description);
}

async function getPasswordEntries(): Promise<Array<{ site: string; username: string }>> {
    return browser.execute(() =>
        Array.from(document.querySelectorAll('password-entry'))
            .map(entry => ({
                site: (entry as HTMLElement).dataset.site ?? '',
                username: (entry as HTMLElement).dataset.username ?? '',
            }))
            .filter(e => e.site !== '')
    );
}

async function deletePasswordAt(index: number): Promise<void> {
    // Dispatch the delete event directly — same as what the shadow DOM button does
    await browser.execute((i: number) => {
        const entry = document.querySelector(`password-entry[data-index="${i}"]`) as HTMLElement;
        if (!entry) throw new Error(`No password-entry with data-index="${i}"`);
        entry.dispatchEvent(new CustomEvent('delete', { bubbles: true, composed: true }));
    }, index);
}

describe('Gerona password manager', () => {

    before(async () => {
        // Wait for the Tauri app window to fully load before any test runs
        await $('#master-password').waitForExist({ timeout: 15000 });
        await setupAlertCapture();
    });

    describe('first session (empty store)', () => {
        it('unlocks successfully with no existing data', async () => {
            await unlock(MASTER_PASSWORD);
            await browser.waitUntil(
                () => browser.execute(() => !document.getElementById('passwords-container')?.classList.contains('hidden')),
                { timeout: 15000, timeoutMsg: 'passwords-container did not become visible after unlock' },
            );
        });

        it('shows an empty password list on first unlock', async () => {
            const entries = await getPasswordEntries();
            expect(entries).toHaveLength(0);
        });

        it('adds a password that appears in the list', async () => {
            await addPassword('example.com', 'alice', 'hunter2', 'My example account');
            await browser.waitUntil(
                async () => (await getPasswordEntries()).length === 1,
                { timeout: 5000, timeoutMsg: 'Password entry did not appear after add' }
            );
            const [entry] = await getPasswordEntries();
            expect(entry.site).toBe('example.com');
            expect(entry.username).toBe('alice');
        });

        it('saves passwords with a success message', async () => {
            await browser.execute(() => (document.getElementById('save-passwords') as HTMLButtonElement).click());
            const alertText = await waitForAlert();
            expect(alertText).toContain('successfully');
        });
    });

    describe('after reload (persistence)', () => {
        before(async () => {
            await browser.refresh();
            await $('#load-passwords').waitForExist({ timeout: 15000 });
            await setupAlertCapture();
        });

        it('rejects a wrong master password', async () => {
            await unlock(WRONG_PASSWORD);
            const alertText = await waitForAlert();
            expect(alertText).toContain('Error');
            const isHidden = await browser.execute(() => document.getElementById('passwords-container')?.classList.contains('hidden'));
            expect(isHidden).toBe(true);
        });

        it('unlocks with the correct password and shows previously saved passwords', async () => {
            await unlock(MASTER_PASSWORD);
            await browser.waitUntil(
                async () => (await getPasswordEntries()).length === 1,
                { timeout: 15000, timeoutMsg: 'Saved passwords did not appear after re-unlock' }
            );
            const [entry] = await getPasswordEntries();
            expect(entry.site).toBe('example.com');
            expect(entry.username).toBe('alice');
        });

        it('deletes a password and leaves the list empty', async () => {
            await deletePasswordAt(0);
            await browser.waitUntil(
                async () => (await getPasswordEntries()).length === 0,
                { timeout: 5000, timeoutMsg: 'Password entry was not removed after delete' }
            );
        });
    });

});
