import './components/unlock-form/unlock-form.js';
import './components/password-list/password-list.js';
import type { UnlockForm } from './components/unlock-form/unlock-form.js';
import type { PasswordList } from './components/password-list/password-list.js';

const unlockForm = document.querySelector('unlock-form') as UnlockForm;
const passwordList = document.querySelector('password-list') as PasswordList;

unlockForm.addEventListener('unlock', (event: Event) => {
    const { detail: masterPassword } = event as CustomEvent<string>;
    passwordList.setMasterPassword(masterPassword);
    passwordList.load();
});
