import { Password } from '../../classes/password/password.js';
import '../gerona-button/gerona-button.js';

export class PasswordEntry extends HTMLElement {
    constructor() {
        super();
        const shadow = this.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = `
            dl {
                border: 1px solid #ddd;
                padding: 1em;
                border-radius: 8px;
                margin: 0 0 1em;
                text-align: left;
            }
            dt { font-weight: bold; margin-top: 0.5em; }
            dt:first-child { margin-top: 0; }
            dd { margin: 0.1em 0 0; }
        `;

        const dl = document.createElement('dl');

        const addField = (labelText: string, className: string) => {
            const dt = document.createElement('dt');
            dt.textContent = labelText;
            const dd = document.createElement('dd');
            dd.className = className;
            dl.appendChild(dt);
            dl.appendChild(dd);
            return dd;
        };

        addField('Site', 'site');
        addField('Username', 'username');
        addField('Password', 'password');
        addField('Description', 'description');

        const deleteBtn = document.createElement('gerona-button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('delete', { bubbles: true, composed: true }));
        });

        shadow.appendChild(style);
        shadow.appendChild(dl);
        shadow.appendChild(deleteBtn);
    }

    public setPassword(password: Password): void {
        const shadow = this.shadowRoot!;
        shadow.querySelector('.site')!.textContent = password.site;
        shadow.querySelector('.username')!.textContent = password.username;
        shadow.querySelector('.password')!.textContent = '*'.repeat(password.password.length);
        shadow.querySelector('.description')!.textContent = password.description ?? '';
    }
}

customElements.define('password-entry', PasswordEntry);
