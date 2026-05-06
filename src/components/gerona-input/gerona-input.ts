export class GeronaInput extends HTMLElement {
    private inputEl!: HTMLInputElement;

    static get observedAttributes() {
        return ['type', 'placeholder', 'label'];
    }

    constructor() {
        super();
        const shadow = this.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = `
            input {
                padding: 0.6em 1.2em;
                border: 1px solid #ccc;
                border-radius: 8px;
                font-size: 1em;
                font-family: inherit;
                outline: none;
                box-shadow: 0 2px 2px rgba(0, 0, 0, 0.2);
            }
            @media (prefers-color-scheme: dark) {
                input { color: #ffffff; background-color: #0f0f0f98; border-color: #555; }
            }
        `;

        this.inputEl = document.createElement('input');
        this.inputEl.type = this.getAttribute('type') ?? 'text';
        this.inputEl.placeholder = this.getAttribute('placeholder') ?? '';

        this.inputEl.addEventListener('input', () => {
            this.dispatchEvent(new CustomEvent('change', {
                detail: this.inputEl.value,
                bubbles: true,
                composed: true,
            }));
        });

        shadow.appendChild(style);
        shadow.appendChild(this.inputEl);
    }

    public attributeChangedCallback(name: string, _oldValue: string, newValue: string): void {
        if (!this.inputEl) return;
        if (name === 'type') this.inputEl.type = newValue;
        if (name === 'placeholder') this.inputEl.placeholder = newValue;
    }

    public get value(): string {
        return this.inputEl?.value ?? '';
    }

    public set value(v: string) {
        if (this.inputEl) this.inputEl.value = v;
    }
}

customElements.define('gerona-input', GeronaInput);
