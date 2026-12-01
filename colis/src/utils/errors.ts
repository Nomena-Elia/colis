export const getOperationErrorMessage = (error: unknown, fallback: string): string => {
    const code = typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : '';

    switch (code) {
        case 'permission-denied':
        case 'firestore/permission-denied':
            return 'Vous n’avez pas l’autorisation d’effectuer cette opération.';
        case 'unauthenticated':
        case 'firestore/unauthenticated':
            return 'Votre session a expiré. Connectez-vous à nouveau.';
        case 'unavailable':
        case 'firestore/unavailable':
        case 'network-request-failed':
            return 'Le service est temporairement inaccessible. Vérifiez votre connexion puis réessayez.';
        default:
            return fallback;
    }
};