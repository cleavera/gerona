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

    const wrapper = document.createElement('dl');
    wrapper.classList.add('password-entry');

    const siteElementLabel = document.createElement('dt');
    siteElementLabel.textContent = 'Site'

    this.siteElement = document.createElement('dd');

    const usernameElementLabel = document.createElement('dt');
    usernameElementLabel.textContent = 'Username';

    this.usernameElement = document.createElement('dd');

    const passwordElementLabel = document.createElement('dt');
    passwordElementLabel.textContent = 'Password';

    this.passwordElement = document.createElement('dd');

    const descriptionElementLabel = document.createElement('dt');
    descriptionElementLabel.textContent = 'Description';

    this.descriptionElement = document.createElement('dd');

    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Delete';

    wrapper.appendChild(siteElementLabel);
    wrapper.appendChild(this.siteElement);
    wrapper.appendChild(usernameElementLabel);
    wrapper.appendChild(this.usernameElement);
    wrapper.appendChild(passwordElementLabel);
    wrapper.appendChild(this.passwordElement);
    wrapper.appendChild(descriptionElementLabel);
    wrapper.appendChild(this.descriptionElement);

    shadowRoot.appendChild(style);
    shadowRoot.appendChild(wrapper);
    shadowRoot.appendChild(deleteButton);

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
