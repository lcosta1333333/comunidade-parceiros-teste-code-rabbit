import { redirect } from "next/navigation";

/**
 * Perfis agora são exibidos via ProfileModal global.
 * Esta rota não é mais usada — redirecionar para a comunidade.
 */
export default function LegacyProfilePage() {
  redirect("/comunidade");
}
