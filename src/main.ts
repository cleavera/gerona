import { Password } from './classes/password/password.js';
import './components/password-entry.js';
import './components/password-input.js';
import { PasswordApi } from './services/password-api/password-api.js';



// State
let passwords: Password[] = [];

// HTML Elements
const masterPasswordInput = document.getElementById(
  'master-password',
) as PasswordInput;
const loadPasswordsButton = document.getElementById(
  'load-passwords',
) as HTMLButtonElement;
const passwordsContainer = document.getElementById(
  'passwords-container',
) as HTMLDivElement;
const passwordsList = document.getElementById(
  'passwords-list',
) as HTMLUListElement;
const newSiteInput = document.getElementById('new-site') as HTMLInputElement;
const newUsernameInput = document.getElementById(
  'new-username',
) as HTMLInputElement;
const newPasswordInput = document.getElementById(
  'new-password',
) as PasswordInput;
const newDescriptionInput = document.getElementById(
  'new-description',
) as HTMLInputElement;
const addPasswordButton = document.getElementById(
  'add-password',
) as HTMLButtonElement;
const savePasswordsButton = document.getElementById(
  'save-passwords',
) as HTMLButtonElement;

// Functions
async function loadPasswords() {
  const loadedPasswords = await PasswordApi.instance().listPasswords(
    masterPasswordInput.value,
  );
  if (loadedPasswords instanceof Error) {
    alert(`Error loading passwords: ${loadedPasswords.message}`);
    return;
  }
  passwords = loadedPasswords;
  renderPasswords();
  passwordsContainer.classList.remove('hidden');
}

function renderPasswords() {
  passwordsList.innerHTML = '';
  passwords.forEach((password, index) => {
    const listElement = document.createElement('li');
    const passwordEntry = document.createElement('password-entry') as PasswordEntry;
    passwordEntry.password = password;
    passwordEntry.dataset.index = index.toString();
    listElement.appendChild(passwordEntry);
    passwordsList.appendChild(listElement);
  });
}

function addPassword() {
  const newPassword = new Password(
    newSiteInput.value,
    newUsernameInput.value,
    newPasswordInput.value,
    newDescriptionInput.value,
  );

  if (!newPassword.site || !newPassword.username || !newPassword.password) {
    alert('Site, username, and password are required.');
    return;
  }

  passwords.push(newPassword);
  renderPasswords();

  // Clear input fields
  newSiteInput.value = '';
  newUsernameInput.value = '';
  newPasswordInput.value = '';
  newDescriptionInput.value = '';
}

async function savePasswords() {
  const result = await PasswordApi.instance().savePasswords(
    masterPasswordInput.value,
    passwords,
  );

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

function deletePassword(index: number) {
  passwords.splice(index, 1);
  renderPasswords();
}

// Event Listeners
loadPasswordsButton.addEventListener('click', loadPasswords);
savePasswordsButton.addEventListener('click', savePasswords);
passwordAdd.addEventListener('password-added', addPassword as EventListener);

passwordsList.addEventListener('delete', (event) => {
  const target = event.target as HTMLElement;
  const index = parseInt(target.dataset.index!, 10);
  deletePassword(index);
});
