import './components/password-input.js';
import { Password } from './classes/password/password.js';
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
    const passwordEntry = document.createElement('li');
    passwordEntry.classList.add('password-entry');

    passwordEntry.innerHTML = `
      <div><label>Site:</label><span>${password.site}</span></div>
      <div><label>Username:</label><span>${password.username}</span></div>
      <div><label>Password:</label><span>${'*'.repeat(password.password.length)}</span></div>
      <div><label>Description:</label><span>${password.description || ''}</span></div>
      <button data-index="${index}" class="delete-password">Delete</button>
    `;

    passwordsList.appendChild(passwordEntry);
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

  alert('Passwords saved successfully!');
}

function deletePassword(index: number) {
  passwords.splice(index, 1);
  renderPasswords();
}

// Event Listeners
loadPasswordsButton.addEventListener('click', loadPasswords);
addPasswordButton.addEventListener('click', addPassword);
savePasswordsButton.addEventListener('click', savePasswords);

passwordsList.addEventListener('click', (event) => {
  const target = event.target as HTMLButtonElement;
  if (target.classList.contains('delete-password')) {
    const index = parseInt(target.getAttribute('data-index')!, 10);
    deletePassword(index);
  }
});