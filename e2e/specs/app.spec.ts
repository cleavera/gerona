// Tests run sequentially and build on each other — this is intentional for a
// desktop app e2e suite where restarting between each test is expensive.
// Suite 1 (first session) must complete before Suite 2 (after reload).

import type { GeronaApp } from '../../src/components/gerona-app/gerona-app';
import type { UnlockForm } from '../../src/components/unlock-form/unlock-form';
import type { PasswordList } from '../../src/components/password-list/password-list';
import type { PasswordEntry } from '../../src/components/password-entry/password-entry';
import type { GeronaNotifications } from '../../src/components/gerona-notifications/gerona-notifications';
import type { GeronaNotification } from '../../src/components/gerona-notification/gerona-notification';

const MASTER_PASSWORD = 'correct-horse-battery-staple';
const WRONG_PASSWORD = 'this-is-the-wrong-password';

async function waitForNotification(timeout = 15000): Promise<{ message: string; type: string }> {
    await browser.waitUntil(
        () => browser.execute(() => {
            const notifications = document.querySelector('gerona-notifications') as GeronaNotifications;
            return notifications.getNotifications().length > 0;
        }),
        { timeout, interval: 200, timeoutMsg: 'Timed out waiting for notification' },
    );
    return browser.execute(() => {
        const notifications = document.querySelector('gerona-notifications') as GeronaNotifications;
        const [first] = notifications.getNotifications();
        const message = first.getMessage();
        const type = first.getType();
        first.dismiss();
        return { message, type };
    });
}

async function unlock(password: string): Promise<void> {
    await browser.execute((p: string) => {
        const app = document.querySelector('gerona-app') as GeronaApp;
        const form = app.getUnlockForm() as UnlockForm;
        form.setPassword(p);
        form.submit();
    }, password);
}

async function addPassword(site: string, username: string, password: string, description = ''): Promise<void> {
    await browser.execute((s: string, u: string, p: string, d: string) => {
        const app = document.querySelector('gerona-app') as GeronaApp;
        const list = app.getPasswordList() as PasswordList;
        list.addEntry(s, u, p, d);
    }, site, username, password, description);
}

async function getPasswordEntries(): Promise<Array<{ site: string; username: string }>> {
    return browser.execute(() => {
        const app = document.querySelector('gerona-app') as GeronaApp;
        const list = app.getPasswordList() as PasswordList;
        return list.getEntries().map((entry: PasswordEntry) => ({
            site: entry.dataset.site ?? '',
            username: entry.dataset.username ?? '',
        })).filter((e: { site: string }) => e.site !== '');
    });
}

async function deletePasswordAt(index: number): Promise<void> {
    await browser.execute((i: number) => {
        const app = document.querySelector('gerona-app') as GeronaApp;
        const list = app.getPasswordList() as PasswordList;
        const entry = list.getEntries().find((el: PasswordEntry) => el.dataset.index === String(i));
        if (!entry) throw new Error(`No password-entry with data-index="${i}"`);
        entry.dispatchEvent(new CustomEvent('delete', { bubbles: true, composed: true }));
    }, index);
}

describe('Gerona password manager', () => {

    before(async () => {
        // Wait for the Tauri app window to fully load before any test runs
        await $('gerona-app').waitForExist({ timeout: 15000 });
    });

    describe('first session (empty store)', () => {
        it('unlocks successfully with no existing data', async () => {
            await unlock(MASTER_PASSWORD);
            await browser.waitUntil(
                () => browser.execute(() => (document.querySelector('gerona-app') as GeronaApp).isUnlocked()),
                { timeout: 15000, timeoutMsg: 'password-list did not become visible after unlock' },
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
            await browser.execute(() => {
                const app = document.querySelector('gerona-app') as GeronaApp;
                app.getPasswordList().save();
            });
            const { message, type } = await waitForNotification();
            expect(type).toBe('success');
            expect(message).toContain('successfully');
        });
    });

    describe('after reload (persistence)', () => {
        before(async () => {
            await browser.refresh();
            await $('gerona-app').waitForExist({ timeout: 15000 });
        });

        it('rejects a wrong master password', async () => {
            await unlock(WRONG_PASSWORD);
            const { message, type } = await waitForNotification();
            expect(type).toBe('error');
            expect(message).toContain('Error');
            const isHidden = await browser.execute(() => !(document.querySelector('gerona-app') as GeronaApp).isUnlocked());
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
