export type AppNotificationType = 'success' | 'warning' | 'error';

export interface AppNotificationDetail {
    type: AppNotificationType;
    message: string;
}

export class AppNotification extends CustomEvent<AppNotificationDetail> {
    public static error(message: string): AppNotification {
        return new AppNotification('error', message);
    }

    public static warning(message: string): AppNotification {
        return new AppNotification('warning', message);
    }

    public static success(message: string): AppNotification {
        return new AppNotification('success', message);
    }

    private constructor(type: AppNotificationType, message: string) {
        super('app-notification', {
            bubbles: true,
            composed: true,
            detail: { type, message },
        });
    }
}
