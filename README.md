# colis
Colis App Mobile

## Notifications mobiles

Le mode par défaut (`VITE_NOTIFICATION_MODE=local`, ou variable absente) écoute les nouvelles notifications Firestore et les affiche localement sur l’appareil du destinataire. Ce mode nécessite que l’application soit ouverte et connectée ; il ne remplace pas les notifications push lorsque l’application est fermée.

Après le passage au plan Firebase Blaze et le déploiement des Cloud Functions, définir `VITE_NOTIFICATION_MODE=push` avant la compilation pour activer le flux push existant à la place du flux local. La fonction `sendPushNotification` dans `functions/src/index.ts` est conservée.

La création d’un colis accepte jusqu’à huit photos JPG/PNG via la caméra native Capacitor ou la galerie, compressées et enregistrées dans la sous-collection Firestore `photos` du colis, ainsi qu’un indicateur de fragilité. Les photos et autres informations apparaissent dans la fiche accessible depuis la liste des colis. Après modification des règles, déployez-les avec `firebase deploy --only firestore:rules`.
