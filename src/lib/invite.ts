// Código de pareja: es también el ID del documento couples/{código}. Sin 0/O/1/I/L para dictarlo sin confusiones.
export const CODE_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LEN = 10;
export const CODE_RE = /^[A-HJKMNP-Z2-9]{10}$/;

/** `randomBytes` debe ser criptográficamente seguro (expo-crypto). 248 = 31×8: descarta bytes para no sesgar el módulo. */
export function makeInviteCode(randomBytes: (n: number) => Uint8Array): string {
  let out = '';
  while (out.length < CODE_LEN) {
    for (const b of randomBytes(CODE_LEN * 2)) {
      if (b < 248 && out.length < CODE_LEN) out += CODE_ALPHA[b % CODE_ALPHA.length];
    }
  }
  return out;
}
