import { extractUsernameFromEmail } from './auditTrail';

export function getCurrentUsername(email: string | null | undefined): string {
  return extractUsernameFromEmail(email);
}
