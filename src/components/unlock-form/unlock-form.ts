import '../gerona-input/gerona-input.js';
import '../gerona-button/gerona-button.js';
import type { GeronaInput } from '../gerona-input/gerona-input.js';

export class UnlockForm extends HTMLElement {
    private passwordInput!: GeronaInput;

    constructor() {
        super();
        const shadow = this.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = `
            .row {
                display: flex;
                gap: 0.5em;
                justify-content: center;
            }
        `;

        const row = document.createElement('div');
        row.className = 'row';

        this.passwordInput = document.createElement('gerona-input') as GeronaInput;
        this.passwordInput.setAttribute('type', 'password');
        this.passwordInput.setAttribute('placeholder', 'Master password');

        const loadBtn = document.createElement('gerona-button');
        loadBtn.textContent = 'Load';
        loadBtn.setAttribute('id', 'load-passwords');
        loadBtn.addEventListener('click', () => this.submit());

        this.passwordInput.addEventListener('keydown', (e: Event) => {
            if ((e as KeyboardEvent).key === 'Enter') this.submit();
        });

        row.appendChild(this.passwordInput);
        row.appendChild(loadBtn);

        shadow.appendChild(style);
        shadow.appendChild(row);
    }

    /** Set the master password value — used by e2e tests */
    setPassword(password: string) {
        this.passwordInput.value = password;
    }

    /** Fire the unlock event — used by e2e tests */
    submit() {
        this.dispatchEvent(new CustomEvent('unlock', {
            detail: this.passwordInput.value,
            bubbles: true,
            composed: true,
        }));
    }
}

customElements.define('unlock-form', UnlockForm);
