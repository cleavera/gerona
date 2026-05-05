export class GeronaButton extends HTMLElement {
    constructor() {
        super();
        const shadow = this.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = `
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
            button:hover { border-color: #396cd8; }
            button:active { border-color: #396cd8; background-color: #e8e8e8; }
            @media (prefers-color-scheme: dark) {
                button { color: #ffffff; background-color: #0f0f0f98; }
                button:active { background-color: #0f0f0f69; }
            }
        `;

        const btn = document.createElement('button');
        btn.appendChild(document.createElement('slot'));

        shadow.appendChild(style);
        shadow.appendChild(btn);
    }
}

customElements.define('gerona-button', GeronaButton);
