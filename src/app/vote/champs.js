"use client";
// Petits éléments de formulaire partagés par les pages de vote.
import { useEffect, useRef } from "react";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Champ du numéro WhatsApp (celui donné à l'inscription au club). */
export function ChampTelephone({ id = "vt-tel", valeur, changer, erreur }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Votre numéro WhatsApp</Label>
      <Input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="77 123 45 67"
        value={valeur}
        onChange={(e) => changer(e.target.value)}
        aria-invalid={erreur ? "true" : undefined}
        aria-describedby={`${id}-aide`}
        className="h-11 text-base"
        required
      />
      <p id={`${id}-aide`} className="text-xs text-muted-foreground">
        Le numéro donné lors de votre inscription au club.
      </p>
    </div>
  );
}

/** Message d'erreur : on le fait défiler à l'écran pour qu'il soit vu. */
export function Alerte({ pb }) {
  const ref = useRef(null);
  useEffect(() => {
    if (pb) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [pb]);
  if (!pb) return null;
  return (
    <p
      ref={ref}
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      {pb.erreur}
    </p>
  );
}
