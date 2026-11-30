const FIREBASE_AUTH_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Adresse e-mail ou mot de passe incorrect.',
  'auth/user-not-found': 'Aucun compte trouvé avec cette adresse e-mail.',
  'auth/wrong-password': 'Mot de passe incorrect.',
  'auth/invalid-email': 'Le format de l’adresse e-mail est invalide.',
  'auth/user-disabled': 'Ce compte a été désactivé.',
  'auth/too-many-requests':
    'Trop de tentatives échouées. Réessaie dans quelques minutes.',
  'auth/network-request-failed':
    'Problème de connexion réseau. Vérifie ta connexion internet.',
  'auth/popup-closed-by-user': 'La fenêtre de connexion Google a été fermée.',
  'auth/cancelled-popup-request': 'La demande de connexion a été annulée.',
  'auth/popup-blocked':
    'La fenêtre pop-up a été bloquée par le navigateur.',
  'auth/account-exists-with-different-credential':
    'Un compte existe déjà avec cette adresse via une autre méthode de connexion.',
  'auth/email-already-in-use': 'Cette adresse e-mail est déjà utilisée.',
  'auth/weak-password': 'Le mot de passe doit contenir au moins 6 caractères.',
};

export function getFirebaseAuthErrorMessage(
  err: unknown,
  fallback = 'Une erreur est survenue lors de la connexion.'
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  if (code && FIREBASE_AUTH_MESSAGES[code]) {
    return FIREBASE_AUTH_MESSAGES[code];
  }

  return fallback;
}