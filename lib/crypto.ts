import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

function getEncryptionKey(): Buffer {
  const hex = process.env.ENCRYPTION_KEY;
  if (!hex || hex.length !== 64) {
    throw new Error("ENCRYPTION_KEY manquant ou invalide (attendu : 64 caractères hex)");
  }
  return Buffer.from(hex, "hex");
}

/**
 * Chiffre un texte avec AES-256-GCM.
 * Retourne une chaîne encodée en hex : iv (32) + authTag (32) + ciphertext
 */
export function encrypt(plainText: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return iv.toString("hex") + tag.toString("hex") + encrypted.toString("hex");
}

/**
 * Déchiffre une chaîne produite par encrypt().
 */
export function decrypt(encryptedHex: string): string {
  const key = getEncryptionKey();

  const ivHex = encryptedHex.slice(0, IV_LENGTH * 2);
  const tagHex = encryptedHex.slice(IV_LENGTH * 2, IV_LENGTH * 2 + TAG_LENGTH * 2);
  const ciphertextHex = encryptedHex.slice(IV_LENGTH * 2 + TAG_LENGTH * 2);

  const iv = Buffer.from(ivHex, "hex");
  const tag = Buffer.from(tagHex, "hex");
  const ciphertext = Buffer.from(ciphertextHex, "hex");

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}
