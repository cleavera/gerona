import type { AppNotificationType } from '../../classes/app-notification/app-notification.js';

export class GeronaNotification extends HTMLElement {
    #message = '';
    #type: AppNotificationType = 'success';

    public setup(type: AppNotificationType, message: string): void {
        this.#type = type;
        this.#message = message;

        const shadow = this.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = `
            :host { display: block; }
            .notification {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 1em;
                padding: 0.75em 1em;
                border-radius: 8px;
                margin-bottom: 0.5em;
                font-size: 0.95em;
            }
            .notification--success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
            .notification--warning { background: #fff3cd; color: #856404; border: 1px solid #ffeeba; }
            .notification--error   { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
            @media (prefers-color-scheme: dark) {
                .notification--success { background: #1a3a24; color: #75c98e; border-color: #2a5c38; }
                .notification--warning { background: #3a2e00; color: #f0c040; border-color: #5c4a00; }
                .notification--error   { background: #3a1a1d; color: #f07080; border-color: #5c2830; }
            }
        `;

        const div = document.createElement('div');
        div.className = `notification notification--${type}`;

        const span = document.createElement('span');
        span.textContent = message;

        const btn = document.createElement('gerona-button');
        btn.textContent = 'Dismiss';
        btn.addEventListener('click', () => this.dismiss());

        div.appendChild(span);
        div.appendChild(btn);
        shadow.appendChild(style);
        shadow.appendChild(div);
    }

    public getMessage(): string {
        return this.#message;
    }

    public getType(): string {
        return this.#type;
    }

    public dismiss(): void {
        this.dispatchEvent(new CustomEvent('notification-dismissed', {
            bubbles: true,
            composed: true,
        }));
    }
}

