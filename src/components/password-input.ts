export class PasswordInput extends HTMLElement {
  private labelElement: HTMLLabelElement;
  private inputElement: HTMLInputElement;

  constructor() {
    super();
    const shadowRoot = this.attachShadow({ mode: 'open' });

    this.labelElement = document.createElement('label');
    this.inputElement = document.createElement('input');
    this.inputElement.type = 'password';

    shadowRoot.appendChild(this.labelElement);
    shadowRoot.appendChild(this.inputElement);

    this.inputElement.addEventListener('input', this.handleInputChange.bind(this));
  }

  static get observedAttributes() {
    return ['label', 'initial-value'];
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (name === 'label') {
      this.labelElement.textContent = newValue;
    } else if (name === 'initial-value') {
      this.inputElement.value = newValue;
    }
  }

  private handleInputChange() {
    this.dispatchEvent(new CustomEvent('change', {
      detail: this.inputElement.value,
      bubbles: true,
      composed: true
    }));
  }

  get value(): string {
    return this.inputElement.value;
  }

  set value(newValue: string) {
    this.inputElement.value = newValue;
  }
}

customElements.define('password-input', PasswordInput);
