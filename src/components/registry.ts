import { GeronaApp } from './gerona-app/gerona-app.js';
import { GeronaButton } from './gerona-button/gerona-button.js';
import { GeronaInput } from './gerona-input/gerona-input.js';
import { GeronaNotification } from './gerona-notification/gerona-notification.js';
import { GeronaNotifications } from './gerona-notifications/gerona-notifications.js';
import { PasswordEntry } from './password-entry/password-entry.js';
import { PasswordAdd } from './password-add/password-add.js';
import { PasswordList } from './password-list/password-list.js';
import { UnlockForm } from './unlock-form/unlock-form.js';

export function registerAll(): void {
    customElements.define('gerona-app', GeronaApp);
    customElements.define('gerona-button', GeronaButton);
    customElements.define('gerona-input', GeronaInput);
    customElements.define('gerona-notification', GeronaNotification);
    customElements.define('gerona-notifications', GeronaNotifications);
    customElements.define('password-entry', PasswordEntry);
    customElements.define('password-add', PasswordAdd);
    customElements.define('password-list', PasswordList);
    customElements.define('unlock-form', UnlockForm);
}
