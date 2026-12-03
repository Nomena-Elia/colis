const configuredMode = import.meta.env.VITE_NOTIFICATION_MODE;

if (configuredMode && configuredMode !== 'local' && configuredMode !== 'push') {
  throw new Error(`Mode de notification invalide : ${configuredMode}`);
}

export const notificationDeliveryMode = configuredMode ?? 'local';
