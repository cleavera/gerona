import type { PasswordList } from '../password-list/password-list.js';
import type { UnlockForm } from '../unlock-form/unlock-form.js';

export class GeronaApp extends HTMLElement {
    #shadow!: ShadowRoot;
    #unlockForm!: UnlockForm;
    #passwordList!: PasswordList;

    public connectedCallback(): void {
        this.#shadow = this.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = `
            :host { display: block; }
            main {
                margin: 0;
                padding-top: 10vh;
                display: flex;
                flex-direction: column;
                justify-content: center;
                text-align: center;
            }
            h1 { text-align: center; }
            [hidden] { display: none !important; }
        `;

        const main = document.createElement('main');

        const h1 = document.createElement('h1');
        h1.textContent = 'Gerona';

        const unlockForm = document.createElement('unlock-form') as UnlockForm;
        const passwordList = document.createElement('password-list') as PasswordList;
        passwordList.hidden = true;

        main.append(h1, unlockForm, passwordList);
        this.#shadow.append(style, main);

        this.#unlockForm = unlockForm;
        this.#passwordList = passwordList;

        this.#shadow.addEventListener('unlock', async (e: Event) => {
            const { detail: masterPassword } = e as CustomEvent<string>;
            this.#passwordList.setMasterPassword(masterPassword);
            const success = await this.#passwordList.load();
            if (success) {
                this.#unlockForm.hidden = true;
                this.#passwordList.hidden = false;
            }
        });
    }

    public getUnlockForm(): UnlockForm {
        return this.#unlockForm;
    }

    public getPasswordList(): PasswordList {
        return this.#passwordList;
    }

    public isUnlocked(): boolean {
        return !this.#passwordList.hidden;
    }
}
