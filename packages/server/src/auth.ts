import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET ?? "carn2-clone-dev-secret";

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 10);
}

export async function comparePassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

export function signToken(payload: { accountId: string; characterId: string }): string {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): { accountId: string; characterId: string } | null {
  try {
    return jwt.verify(token, SECRET) as { accountId: string; characterId: string };
  } catch {
    return null;
  }
}
