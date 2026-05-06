import type { AppNotificationDetail } from '../../classes/app-notification/app-notification.js';
import type { GeronaNotification } from '../gerona-notification/gerona-notification.js';

export class GeronaNotifications extends HTMLElement {
    private shadow!: ShadowRoot;

    public connectedCallback(): void {
        this.shadow = this.attachShadow({ mode: 'open' });

        const style = document.createElement('style');
        style.textContent = `
            :host {
                display: block;
                position: fixed;
                bottom: 1em;
                right: 1em;
                width: 24em;
                z-index: 1000;
            }
        `;

        this.shadow.appendChild(style);

        document.addEventListener('app-notification', (e: Event) => {
            const { type, message } = (e as CustomEvent<AppNotificationDetail>).detail;
            const notification = document.createElement('gerona-notification') as GeronaNotification;
            notification.setup(type, message);
            notification.addEventListener('notification-dismissed', () => {
                this.shadow.removeChild(notification);
            });
            this.shadow.appendChild(notification);
        });
    }

    public getNotifications(): GeronaNotification[] {
        return Array.from(this.shadow.querySelectorAll('gerona-notification'));
    }
}

