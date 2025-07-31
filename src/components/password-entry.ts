import { Password } from '../classes/password/password.js';

export class PasswordEntry extends HTMLElement {
  private siteElement: HTMLSpanElement;
  private usernameElement: HTMLSpanElement;
  private passwordElement: HTMLSpanElement;
  private descriptionElement: HTMLSpanElement;

  constructor() {
    super();
    const shadowRoot = this.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .password-entry {
        border: 1px solid #ddd;
        padding: 1em;
        margin-bottom: 1em;
        border-radius: 8px;
      }
      .password-entry div {
        margin-bottom: 0.5em;
      }
      .password-entry label {
        font-weight: bold;
        margin-right: 0.5em;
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
        margin: 0 0.5em;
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
    wrapper.classList.add('password-entry');

    wrapper.innerHTML = `
      <div><label>Site:</label><span id="site"></span></div>
      <div><label>Username:</label><span id="username"></span></div>
      <div><label>Password:</label><span id="password"></span></div>
      <div><label>Description:</label><span id="description"></span></div>
      <button class="delete-password">Delete</button>
    `;

    shadowRoot.appendChild(style);
    shadowRoot.appendChild(wrapper);

    this.siteElement = shadowRoot.getElementById('site') as HTMLSpanElement;
    this.usernameElement = shadowRoot.getElementById('username') as HTMLSpanElement;
    this.passwordElement = shadowRoot.getElementById('password') as HTMLSpanElement;
    this.descriptionElement = shadowRoot.getElementById('description') as HTMLSpanElement;

    const deleteButton = shadowRoot.querySelector('.delete-password')!;
    deleteButton.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('delete', { bubbles: true, composed: true }));
    });
  }

  set password(password: Password) {
    this.siteElement.textContent = password.site;
    this.usernameElement.textContent = password.username;
    this.passwordElement.textContent = '*'.repeat(password.password.length);
    this.descriptionElement.textContent = password.description || '';
  }
}

customElements.define('password-entry', PasswordEntry);
