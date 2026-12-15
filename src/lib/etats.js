// États d'une membre, partagés entre le serveur et le navigateur.
export const ETATS = {
  nouvelle: "Nouvelle",
  contactee: "Contactée",
  validee: "Validée",
  refusee: "Refusée",
};

export function isEtat(v) {
  return Object.prototype.hasOwnProperty.call(ETATS, v);
}
