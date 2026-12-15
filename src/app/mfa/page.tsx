"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { recordVerification } from "./actions";
import { signOut } from "@/app/login/actions";

export default function MfaPage() {
  const [client] = useState(createSupabaseBrowserClient);
  const [factor, setFactor] = useState("");
  const [qr, setQr] = useState("");
  const [setup, setSetup] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    client.auth.mfa.listFactors().then(({ data, error }) => {
      if (error) setError("Unable to check your authenticator. Sign in again.");
      else if (data.totp.length) setFactor(data.totp[0].id);
      else setSetup(true);
      setBusy(false);
    });
  }, [client]);

  async function enroll() {
    setBusy(true);
    setError("");
    try {
      const { data, error } = await client.auth.mfa.enroll({
        factorType: "totp", issuer: "ISIBAG Asset Desk",
        friendlyName: "Asset Desk " + new Date().toISOString(),
      });
      if (error) throw error;
      setFactor(data.id);
      setQr(data.totp.qr_code);
      setSetup(false);
    } catch {
      setError("Enrollment failed. Contact IT to check authenticator settings.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(form: FormData) {
    setBusy(true);
    setError("");
    try {
      const { error } = await client.auth.mfa.challengeAndVerify({
        factorId: factor, code: String(form.get("code")).trim(),
      });
      if (error) throw error;
      await recordVerification();
      window.location.replace("/assets?view=dashboard");
    } catch {
      setError("Verification failed. Enter a fresh code and try again.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md p-8 mt-12 space-y-5">
      <h1 className="text-xl font-semibold">Administrator verification</h1>
      {setup && <button disabled={busy} onClick={enroll} className="btn-primary px-4 py-2 rounded-lg">Set up an authenticator</button>}
      {qr && <div>Scan this code with your authenticator app.
        <img src={qr} width={220} height={220} alt="Authenticator enrollment QR code" />
      </div>}
      {factor && <form action={verify} className="space-y-4">
        <label>Six-digit authenticator code
          <input className="block border rounded-lg p-3 w-full" name="code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" />
        </label>
        <button disabled={busy} className="btn-primary px-4 py-2 rounded-lg">Verify</button>
      </form>}
      {error && <p role="alert">{error}</p>}
      <form action={signOut}><button className="underline">Sign out</button></form>
    </main>
  );
}
