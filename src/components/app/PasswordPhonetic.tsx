import { passwordPhonetic } from "@/lib/password-phonetic";

export function PasswordPhonetic({ password, visible }: { password: string | null | undefined; visible: boolean }) {
  if (!visible || !password) return null;
  return <p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground" aria-label="Password phonetic spelling">
    <span className="font-semibold text-foreground">Password spelling: </span>{passwordPhonetic(password)}
  </p>;
}