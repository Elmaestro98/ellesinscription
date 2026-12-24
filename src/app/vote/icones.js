// Une icône par commission (bibliothèque lucide, la même que shadcn/ui).
// Pour une nouvelle commission : ajouter son slug ici, sinon l'icône par défaut s'affiche.
import { CalendarHeart, HandHeart, Handshake, Megaphone, Wallet, GraduationCap, UserPlus, Users } from "lucide-react";

const ICONES = {
  evenementiel: CalendarHeart,
  solidarite: HandHeart,
  partenariats: Handshake,
  communication: Megaphone,
  finance: Wallet,
  formation: GraduationCap,
  adhesion: UserPlus,
};

export function iconeCommission(slug) {
  return ICONES[slug] ?? Users;
}
