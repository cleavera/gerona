import { Password } from '../../classes/password/password.js';
import { PasswordApi } from '../../services/password-api/password-api.js';
import { PasswordEntry } from '../password-entry/password-entry.js';
import type { PasswordAdd } from '../password-add/password-add.js';
import '../password-add/password-add.js';
import '../gerona-button/gerona-button.js';

export class PasswordList extends HTMLElement {
    private passwords: Password[] = [];
    private _masterPassword = '';
    private shadow: ShadowRoot;

    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
        this.shadow.innerHTML = `
            <h2>Passwords</h2>
            <ul id="passwords-list"></ul>
            <password-add></password-add>
            <div class="row">
                <gerona-button id="save-passwords">Save</gerona-button>
            </div>
        `;

        this.shadow.querySelector('password-add')!.addEventListener('password-added', (e: Event) => {
            const { detail } = e as CustomEvent<Password>;
            this.passwords.push(detail);
            this.renderPasswords();
        });

        this.shadow.querySelector('#passwords-list')!.addEventListener('delete', (e: Event) => {
            const target = e.target as HTMLElement;
            const index = parseInt(target.dataset.index!, 10);
            this.passwords.splice(index, 1);
            this.renderPasswords();
        });

        this.shadow.querySelector('#save-passwords')!.addEventListener('click', () => this.savePasswords());
    }

    getEntries(): PasswordEntry[] {
        return Array.from(this.shadow.querySelectorAll('password-entry'));
    }

    addEntry(site: string, username: string, password: string, description: string) {
        const form = this.shadow.querySelector('password-add') as PasswordAdd;
        form.setSite(site);
        form.setUsername(username);
        form.setPassword(password);
        form.setDescription(description);
        form.submit();
    }

    set masterPassword(p: string) {
        this._masterPassword = p;
    }

    async load() {
        const result = await PasswordApi.instance().listPasswords(this._masterPassword);
        if (result instanceof Error) {
            alert(`Error loading passwords: ${result.message}`);
            return;
        }
        this.passwords = result;
        this.renderPasswords();
        this.classList.remove('hidden');
    }

    private renderPasswords() {
        const list = this.shadow.querySelector<HTMLUListElement>('#passwords-list')!;
        list.innerHTML = '';
        this.passwords.forEach((password, index) => {
            const li = document.createElement('li');
            const entry = document.createElement('password-entry') as PasswordEntry;
            entry.password = password;
            entry.dataset.index = index.toString();
            entry.dataset.site = password.site;
            entry.dataset.username = password.username;
            li.appendChild(entry);
            list.appendChild(li);
        });
    }

    async save() {
        return this.savePasswords();
    }

    private async savePasswords() {
        const result = await PasswordApi.instance().savePasswords(this._masterPassword, this.passwords);
        if (result instanceof Error) {
            alert(`Error saving passwords: ${result.message}`);
            return;
        }
        if (result.warnings.length > 0) {
            alert(`Passwords saved, but backup failed:\n\n${result.warnings.join('\n')}\n\nConsider exporting your passwords manually.`);
            return;
        }
        alert('Passwords saved successfully!');
    }
}

customElements.define('password-list', PasswordList);
