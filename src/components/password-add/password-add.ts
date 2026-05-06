import { Password } from '../../classes/password/password.js';
import '../gerona-input/gerona-input.js';
import '../gerona-button/gerona-button.js';
import type { GeronaInput } from '../gerona-input/gerona-input.js';

export class PasswordAdd extends HTMLElement {
    private siteInput!: GeronaInput;
    private usernameInput!: GeronaInput;
    private passwordInput!: GeronaInput;
    private descriptionInput!: GeronaInput;

    constructor() {
        super();
        const shadow = this.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = `
            .row {
                display: flex;
                gap: 0.5em;
                flex-wrap: wrap;
                justify-content: center;
                margin-top: 1em;
            }
        `;

        const row = document.createElement('div');
        row.className = 'row';

        const makeInput = (type: string, placeholder: string): GeronaInput => {
            const input = document.createElement('gerona-input') as GeronaInput;
            input.setAttribute('type', type);
            input.setAttribute('placeholder', placeholder);
            return input;
        };

        this.siteInput = makeInput('text', 'Site');
        this.usernameInput = makeInput('text', 'Username');
        this.passwordInput = makeInput('password', 'Password');
        this.descriptionInput = makeInput('text', 'Description');

        const addBtn = document.createElement('gerona-button');
        addBtn.textContent = 'Add';
        addBtn.addEventListener('click', () => this.addPassword());

        row.append(this.siteInput, this.usernameInput, this.passwordInput, this.descriptionInput, addBtn);

        shadow.appendChild(style);
        shadow.appendChild(row);
    }

    public setSite(value: string): void { this.siteInput.value = value; }
    public setUsername(value: string): void { this.usernameInput.value = value; }
    public setPassword(value: string): void { this.passwordInput.value = value; }
    public setDescription(value: string): void { this.descriptionInput.value = value; }
    public submit(): void { this.addPassword(); }

    private addPassword(): void {
        const newPassword = new Password(
            this.siteInput.value,
            this.usernameInput.value,
            this.passwordInput.value,
            this.descriptionInput.value || null,
        );

        if (!newPassword.site || !newPassword.username || !newPassword.password) {
            alert('Site, username, and password are required.');
            return;
        }

        this.dispatchEvent(new CustomEvent('password-added', {
            detail: newPassword,
            bubbles: true,
            composed: true,
        }));

        this.siteInput.value = '';
        this.usernameInput.value = '';
        this.passwordInput.value = '';
        this.descriptionInput.value = '';
    }
}

customElements.define('password-add', PasswordAdd);
