"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteAccount } from "./actions";

export function DeleteAccountForm() {
  const [value, setValue] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await deleteAccount({ confirmation: value });
          if (result) setMessage(result.message);
        });
      }}
    >
      <label className="block space-y-1 text-sm">
        <span>
          Para confirmar, escribe <strong>BORRAR</strong>
        </span>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          className="block w-full max-w-xs rounded-md border border-border bg-background px-3 py-2"
        />
      </label>
      <Button type="submit" disabled={pending || value.trim() !== "BORRAR"}>
        {pending ? "Borrando…" : "Borrar mi cuenta y mis datos"}
      </Button>
      {message && (
        <p role="alert" className="text-sm text-fragil">
          {message}
        </p>
      )}
    </form>
  );
}
