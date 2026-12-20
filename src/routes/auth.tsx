import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, ShieldCheck, User } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { fieldErrors, loginSchema, registerSchema, usernameToEmail } from "@/lib/booking";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: pageMeta(
      "Masuk",
      "Masuk ke BengkelKu sebagai Admin atau Client untuk booking dan mengelola servis motor.",
    ),
  }),
  component: AuthPage,
});

const DEMO_ACCOUNTS = [
  { username: "admin", password: "admin123", label: "Admin", role: "Admin bengkel", icon: ShieldCheck },
  { username: "budi", password: "budi123", label: "Budi", role: "Client", icon: User },
  { username: "sari", password: "sari123", label: "Sari", role: "Client", icon: User },
] as const;

async function homePathFor(userId: string): Promise<"/admin" | "/layanan"> {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  return data?.some((r) => r.role === "admin") ? "/admin" : "/layanan";
}

function FieldError({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <p className="text-xs font-medium text-destructive" role="alert">
      {message}
    </p>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});
  const [reg, setReg] = useState({ fullName: "", username: "", password: "" });
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  // Sudah masuk? Langsung ke halaman utama sesuai peran.
  useEffect(() => {
    let cancelled = false;
    void supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!user || cancelled) return;
      const to = await homePathFor(user.id);
      if (!cancelled) void navigate({ to, replace: true });
    });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function signIn(name: string, pass: string, key: string) {
    setBusy(key);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(name),
      password: pass,
    });
    if (error || !data.user) {
      setBusy(null);
      toast.error(
        error?.message === "Invalid login credentials" || !error
          ? "Username atau password salah."
          : "Gagal masuk. Coba lagi sebentar lagi.",
      );
      return;
    }
    const to = await homePathFor(data.user.id);
    await navigate({ to, replace: true });
  }

  function handleLogin(event: FormEvent) {
    event.preventDefault();
    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setLoginErrors(fieldErrors(parsed.error));
      return;
    }
    setLoginErrors({});
    void signIn(parsed.data.username, parsed.data.password, "login");
  }

  async function handleRegister(event: FormEvent) {
    event.preventDefault();
    const parsed = registerSchema.safeParse(reg);
    if (!parsed.success) {
      setRegErrors(fieldErrors(parsed.error));
      return;
    }
    setRegErrors({});
    setBusy("register");
    const { data, error } = await supabase.auth.signUp({
      email: usernameToEmail(parsed.data.username),
      password: parsed.data.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { username: parsed.data.username, full_name: parsed.data.fullName },
      },
    });
    if (error) {
      setBusy(null);
      const message = error.message.toLowerCase();
      if (message.includes("already") || message.includes("database error")) {
        setRegErrors({ username: "Username sudah dipakai. Pilih yang lain." });
      } else if (message.includes("weak") || message.includes("password")) {
        setRegErrors({ password: "Password terlalu mudah ditebak. Gunakan yang lebih kuat." });
      } else {
        toast.error("Pendaftaran gagal. Coba lagi sebentar lagi.");
      }
      return;
    }
    if (!data.session) {
      setBusy(null);
      toast.success("Akun dibuat. Silakan masuk.");
      return;
    }
    toast.success("Akun berhasil dibuat. Selamat datang!");
    await navigate({ to: "/layanan", replace: true });
  }

  const disabled = busy !== null;

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-ink-foreground lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 size-96 rounded-full bg-primary/40 blur-3xl"
          aria-hidden="true"
        />
        <Link to="/" className="relative">
          <Logo inverted />
        </Link>
        <div className="relative">
          <h2 className="max-w-md text-5xl leading-[1.05] font-extrabold">
            Motor sehat, <span className="text-primary-glow">jadwal rapi.</span>
          </h2>
          <p className="mt-4 max-w-sm text-ink-foreground/70">
            Booking servis, pantau status pengerjaan, dan kelola bengkel dalam satu tempat.
          </p>
        </div>
        <div className="hazard-stripes relative h-2 w-40 rounded-full" aria-hidden="true" />
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-block lg:hidden">
            <Logo />
          </Link>
          <h1 className="text-3xl font-extrabold">Masuk ke BengkelKu</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gunakan akun Anda, atau coba salah satu akun demo di bawah.
          </p>

          <Tabs defaultValue="masuk" className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="masuk">Masuk</TabsTrigger>
              <TabsTrigger value="daftar">Daftar</TabsTrigger>
            </TabsList>

            <TabsContent value="masuk">
              <form onSubmit={handleLogin} className="mt-4 space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="login-username">Username</Label>
                  <Input
                    id="login-username"
                    autoComplete="username"
                    autoCapitalize="none"
                    maxLength={20}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    aria-invalid={Boolean(loginErrors["username"])}
                  />
                  <FieldError message={loginErrors["username"]} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    maxLength={72}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={Boolean(loginErrors["password"])}
                  />
                  <FieldError message={loginErrors["password"]} />
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={disabled}>
                  {busy === "login" ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                  Masuk
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="daftar">
              <form onSubmit={handleRegister} className="mt-4 space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name">Nama lengkap</Label>
                  <Input
                    id="reg-name"
                    autoComplete="name"
                    maxLength={60}
                    value={reg.fullName}
                    onChange={(e) => setReg({ ...reg, fullName: e.target.value })}
                    aria-invalid={Boolean(regErrors["fullName"])}
                  />
                  <FieldError message={regErrors["fullName"]} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-username">Username</Label>
                  <Input
                    id="reg-username"
                    autoComplete="username"
                    autoCapitalize="none"
                    maxLength={20}
                    value={reg.username}
                    onChange={(e) => setReg({ ...reg, username: e.target.value })}
                    aria-invalid={Boolean(regErrors["username"])}
                  />
                  <FieldError message={regErrors["username"]} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">Password</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    maxLength={72}
                    value={reg.password}
                    onChange={(e) => setReg({ ...reg, password: e.target.value })}
                    aria-invalid={Boolean(regErrors["password"])}
                  />
                  <FieldError message={regErrors["password"]} />
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={disabled}>
                  {busy === "register" ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : null}
                  Daftar sebagai Client
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <section className="mt-8 rounded-2xl border bg-card p-4 shadow-soft" aria-labelledby="demo">
            <h2 id="demo" className="font-sans text-sm font-bold tracking-normal">
              Masuk cepat dengan akun demo
            </h2>
            <div className="mt-3 grid gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.username}
                  type="button"
                  disabled={disabled}
                  onClick={() => void signIn(account.username, account.password, account.username)}
                  className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-background px-3 py-2.5 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
                    {busy === account.username ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <account.icon className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">Masuk sebagai {account.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {account.username} / {account.password}
                    </span>
                  </span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                    {account.role}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
