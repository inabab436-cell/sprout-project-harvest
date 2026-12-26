import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { primaryButton } from "@/components/Screen";
import { panelSignInFn } from "@/lib/fanly-admin.functions";
import { useT } from "@/lib/i18n";

const field =
  "h-12 w-full rounded-2xl border bg-card px-4 text-base outline-hidden transition placeholder:text-muted-foreground focus-visible:border-ring";

export function AdminLogin() {
  const { t } = useT();
  const queryClient = useQueryClient();
  const signIn = useServerFn(panelSignInFn);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const attempt = useMutation({
    mutationFn: () => signIn({ data: { email, password } }),
    onSuccess: async ({ result }) => {
      if (result === "ok") await queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
  });
  const result = attempt.isError ? "failed" : attempt.data?.result;
  const message =
    result === "wrong"
      ? t.admin.wrong
      : result === "locked"
        ? t.admin.locked
        : result === "unset"
          ? t.admin.unset
          : result === "unready"
            ? t.admin.loadFailed
            : result === "failed"
              ? t.admin.failed
              : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!attempt.isPending) attempt.mutate();
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-3 py-8">
      <h1 className="mb-3 font-display text-[1.375rem] font-bold leading-snug">{t.admin.title}</h1>
      <input
        type="email"
        dir="ltr"
        required
        autoComplete="username"
        aria-label={t.admin.email}
        placeholder={t.admin.email}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={field}
      />
      <input
        type="password"
        dir="ltr"
        required
        autoComplete="current-password"
        aria-label={t.admin.password}
        placeholder={t.admin.password}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={field}
      />
      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
      <button type="submit" disabled={attempt.isPending} className={`${primaryButton} mt-2`}>
        {t.admin.enter}
      </button>
    </form>
  );
}
