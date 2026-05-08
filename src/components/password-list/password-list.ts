import { Password } from '../../classes/password/password.js';
import { PasswordApi } from '../../services/password-api/password-api.js';
import { AppNotification } from '../../classes/app-notification/app-notification.js';
import type { PasswordEntry } from '../password-entry/password-entry.js';
import type { PasswordAdd } from '../password-add/password-add.js';

export class PasswordList extends HTMLElement {
    #passwords: Password[] = [];
    #masterPassword = '';
    #shadow: ShadowRoot;

    constructor() {
        super();
        this.#shadow = this.attachShadow({ mode: 'open' });
    }

    public connectedCallback(): void {
        this.#shadow.innerHTML = `
            <style>
                .row { display: flex; justify-content: center; margin-top: 1em; }
            </style>
            <h2>Passwords</h2>
            <ul id="passwords-list"></ul>
            <password-add></password-add>
            <div class="row">
                <gerona-button id="save-passwords">Save</gerona-button>
            </div>
        `;

        this.#shadow.querySelector('password-add')!.addEventListener('password-added', (e: Event) => {
            const { detail } = e as CustomEvent<Password>;
            this.#passwords.push(detail);
            this.#renderPasswords();
        });

        this.#shadow.querySelector('#passwords-list')!.addEventListener('delete', (e: Event) => {
            const target = e.target as HTMLElement;
            const index = parseInt(target.dataset.index!, 10);
            this.#passwords.splice(index, 1);
            this.#renderPasswords();
        });

        this.#shadow.querySelector('#save-passwords')!.addEventListener('click', () => this.#savePasswords());
    }

    public getEntries(): PasswordEntry[] {
        return Array.from(this.#shadow.querySelectorAll('password-entry'));
    }

    public addEntry(site: string, username: string, password: string, description: string): void {
        const form = this.#shadow.querySelector('password-add') as PasswordAdd;
        form.setSite(site);
        form.setUsername(username);
        form.setPassword(password);
        form.setDescription(description);
        form.submit();
    }

    public setMasterPassword(p: string): void {
        this.#masterPassword = p;
    }

    public async load(): Promise<boolean> {
        const result = await PasswordApi.instance().listPasswords(this.#masterPassword);
        if (result instanceof Error) {
            this.dispatchEvent(AppNotification.error(`Error loading passwords: ${result.message}`));
            return false;
        }
        this.#passwords = result;
        this.#renderPasswords();
        return true;
    }

    #renderPasswords(): void {
        const list = this.#shadow.querySelector<HTMLUListElement>('#passwords-list')!;
        list.innerHTML = '';

        this.#passwords.forEach((password, index) => {
            const li = document.createElement('li');
            const entry = document.createElement('password-entry') as PasswordEntry;
            entry.setPassword(password);
            entry.dataset.index = index.toString();
            entry.dataset.site = password.site;
            entry.dataset.username = password.username;
            li.appendChild(entry);
            list.appendChild(li);
        });
    }

    public async save(): Promise<void> {
        return this.#savePasswords();
    }

    async #savePasswords(): Promise<void> {
        const result = await PasswordApi.instance().savePasswords(this.#masterPassword, this.#passwords);

        if (result instanceof Error) {
            this.dispatchEvent(AppNotification.error(`Error saving passwords: ${result.message}`));
            return;
        }

        if (result.warnings.length > 0) {
            this.dispatchEvent(AppNotification.warning(`Passwords saved, but backup failed:\n\n${result.warnings.join('\n')}\n\nConsider exporting your passwords manually.`));
            return;
        }

        this.dispatchEvent(AppNotification.success('Passwords saved successfully!'));
    }
}

