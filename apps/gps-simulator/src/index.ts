import { createHash, createHmac, randomUUID } from 'node:crypto';

const apiBaseUrl = process.env['GPS_API_BASE_URL'] ?? 'http://localhost:5000';
const deviceId = requireEnvironment('GPS_SIMULATOR_DEVICE_ID');
const deviceSecret = requireEnvironment('GPS_SIMULATOR_SECRET');
const messageId = randomUUID();
const body = JSON.stringify({ schemaVersion: 1, messageId, deviceId, latitude: 23.8103, longitude: 90.4125, speedKph: 0, headingDegrees: 0, ignitionOn: true, deviceTimestampUtc: new Date().toISOString(), sequenceNumber: Date.now() });
const timestamp = Math.floor(Date.now() / 1000).toString();
const nonce = randomUUID();
const bodyHash = createHash('sha256').update(body).digest('hex');
const signature = createHmac('sha256', deviceSecret).update(['POST', '/gps/v1/messages', timestamp, nonce, bodyHash, deviceId].join('\n')).digest('base64');

const response = await fetch(`${apiBaseUrl}/gps/v1/messages`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'idempotency-key': messageId, 'x-gps-device-id': deviceId, 'x-gps-timestamp': timestamp, 'x-gps-nonce': nonce, 'x-gps-signature': signature },
  body,
});
console.log(response.status, await response.text());

function requireEnvironment(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set.`);
  return value;
}
