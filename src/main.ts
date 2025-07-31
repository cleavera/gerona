import { Password } from './classes/password/password.js';
import { PasswordApi } from './services/password-api/password-api.js';



// State
let passwords: Password[] = [];

// HTML Elements
const masterPasswordInput = document.getElementById(
  'master-password',
) as HTMLInputElement;
const loadPasswordsButton = document.getElementById(
  'load-passwords',
) as HTMLButtonElement;
const passwordsContainer = document.getElementById(
  'passwords-container',
) as HTMLDivElement;
const passwordsTableBody = document.querySelector(
  '#passwords-table tbody',
) as HTMLTableSectionElement;
const newSiteInput = document.getElementById('new-site') as HTMLInputElement;
const newUsernameInput = document.getElementById(
  'new-username',
) as HTMLInputElement;
const newPasswordInput = document.getElementById(
  'new-password',
) as HTMLInputElement;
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
  passwordsTableBody.innerHTML = '';
  passwords.forEach((password, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${password.site}</td>
      <td>${password.username}</td>
      <td>${'*'.repeat(password.password.length)}</td>
      <td>${password.description || ''}</td>
      <td><button data-index="${index}" class="delete-password">Delete</button></td>
    `;
    passwordsTableBody.appendChild(row);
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

passwordsTableBody.addEventListener('click', (event) => {
  const target = event.target as HTMLButtonElement;
  if (target.classList.contains('delete-password')) {
    const index = parseInt(target.getAttribute('data-index')!, 10);
    deletePassword(index);
  }
});