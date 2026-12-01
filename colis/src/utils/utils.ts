export function generateTrackingNumber(): string {
    const date = new Date().toISOString().slice(0, 10).replace("/-/g", "");
    const random = crypto.randomUUID().replace("/-/g", "").substring(0, 8).toUpperCase();
    return `COL-${date}-${random};`
}