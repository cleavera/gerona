import { Password } from '../classes/password/password.js';
import './password-input.js';

export class PasswordAdd extends HTMLElement {
  private siteInput: HTMLInputElement;
  private usernameInput: HTMLInputElement;
  private passwordInput: HTMLInputElement;
  private descriptionInput: HTMLInputElement;
  private addButton: HTMLButtonElement;

  constructor() {
    super();
    const shadowRoot = this.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .row {
        display: flex;
        gap: 10px;
        margin-bottom: 10px;
      }
      input[type="text"], input[type="password"] {
        padding: 0.6em 1.2em;
        border: 1px solid #ccc;
        border-radius: 8px;
        font-size: 1em;
        flex-grow: 1;
      }
      button {
        border-radius: 8px;
        border: 1px solid transparent;
        padding: 0.6em 1.2em;
        font-size: 1em;
        font-weight: 500;
        font-family: inherit;
        color: #0f0f0f;
        background-color: #ffffff;
        transition: border-color 0.25s;
        box-shadow: 0 2px 2px rgba(0, 0, 0, 0.2);
        cursor: pointer;
      }
      button:hover {
        border-color: #396cd8;
      }
      button:active {
        border-color: #396cd8;
        background-color: #e8e8e8;
      }
    `;

    const wrapper = document.createElement('div');
    wrapper.classList.add('row');
    wrapper.innerHTML = `
      <input type="text" id="new-site" placeholder="Site" />
      <input type="text" id="new-username" placeholder="Username" />
      <password-input id="new-password" label="Password"></password-input>
      <input type="text" id="new-description" placeholder="Description" />
      <button id="add-password">Add</button>
    `;

    shadowRoot.appendChild(style);
    shadowRoot.appendChild(wrapper);

    this.siteInput = shadowRoot.getElementById('new-site') as HTMLInputElement;
    this.usernameInput = shadowRoot.getElementById('new-username') as HTMLInputElement;
    this.passwordInput = shadowRoot.getElementById('new-password') as HTMLInputElement;
    this.descriptionInput = shadowRoot.getElementById('new-description') as HTMLInputElement;
    this.addButton = shadowRoot.getElementById('add-password') as HTMLButtonElement;

    this.addButton.addEventListener('click', this.addPassword.bind(this));
  }

  private addPassword() {
    const newPassword = new Password(
      this.siteInput.value,
      this.usernameInput.value,
      this.passwordInput.value,
      this.descriptionInput.value,
    );

    if (!newPassword.site || !newPassword.username || !newPassword.password) {
      alert('Site, username, and password are required.');
      return;
    }

    this.dispatchEvent(new CustomEvent('password-added', {
      detail: newPassword,
      bubbles: true,
      composed: true
    }));

    // Clear input fields
    this.siteInput.value = '';
    this.usernameInput.value = '';
    this.passwordInput.value = '';
    this.descriptionInput.value = '';
  }
}

customElements.define('password-add', PasswordAdd);
