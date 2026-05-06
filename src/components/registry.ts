import { GeronaButton } from './gerona-button/gerona-button.js';
import { GeronaInput } from './gerona-input/gerona-input.js';
import { PasswordEntry } from './password-entry/password-entry.js';
import { PasswordAdd } from './password-add/password-add.js';
import { PasswordList } from './password-list/password-list.js';
import { UnlockForm } from './unlock-form/unlock-form.js';

export function registerAll(): void {
    customElements.define('gerona-button', GeronaButton);
    customElements.define('gerona-input', GeronaInput);
    customElements.define('password-entry', PasswordEntry);
    customElements.define('password-add', PasswordAdd);
    customElements.define('password-list', PasswordList);
    customElements.define('unlock-form', UnlockForm);
}
