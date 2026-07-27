"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { FiUser, FiLock, FiArrowRight, FiAlertCircle } from "react-icons/fi";
import { HiSparkles } from "react-icons/hi2";

export default function LoginForm() {
  const router = useRouter();
  const [nome, setNome] = useState("gerencia");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [shake, setShake] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, senha }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        setErro(data.message || "Falha no login.");
        setShake(true);
        setTimeout(() => setShake(false), 500);
        return;
      }

      const loggedNome = String(data.nome ?? nome)
        .trim()
        .toLowerCase();

      if (loggedNome === "adm") {
        router.push("/admin");
      } else {
        router.push("/entregas");
      }
    } catch {
      setErro("Não foi possível conectar. Tente novamente.");
      setShake(true);
      setTimeout(() => setShake(false), 500);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-5 py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(118,188,33,0.18),transparent_45%),radial-gradient(ellipse_at_80%_90%,rgba(30,61,114,0.9),transparent_50%),linear-gradient(160deg,#0c1a36_0%,#162d59_55%,#0c1a36_100%)]" />

      <div className="animate-ambient pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-eco-lime/10 blur-3xl" />
      <div className="animate-ambient pointer-events-none absolute -right-16 bottom-10 h-80 w-80 rounded-full bg-eco-navy-soft/60 blur-3xl [animation-delay:2s]" />

      <HiSparkles className="animate-float-spark pointer-events-none absolute left-[12%] top-[18%] text-eco-white/40 text-lg" />
      <HiSparkles className="animate-float-spark pointer-events-none absolute right-[18%] top-[28%] text-eco-lime/50 text-sm [animation-delay:1.2s]" />
      <HiSparkles className="animate-float-spark pointer-events-none absolute bottom-[22%] left-[22%] text-eco-white/30 text-base [animation-delay:2.4s]" />

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 flex flex-col items-center text-center"
        >
          <Image
            src="/logo.jpg"
            alt="EcoClean"
            width={280}
            height={120}
            priority
            style={{ width: "auto", height: "auto" }}
            className="w-[min(100%,280px)] rounded-sm shadow-[0_20px_60px_rgba(0,0,0,0.35)]"
          />
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
            className="mt-5 font-display text-sm tracking-[0.28em] text-eco-mist uppercase"
          >
            Acesso ao sistema
          </motion.p>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className={`space-y-5 rounded-2xl border border-eco-border bg-eco-glass p-7 backdrop-blur-xl ${
            shake ? "animate-shake" : ""
          }`}
        >
          <motion.label
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35, duration: 0.45 }}
            className="block space-y-2"
          >
            <span className="text-xs font-medium tracking-wide text-eco-mist uppercase">
              Nome
            </span>
            <div className="group relative">
              <FiUser className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-eco-mist transition-colors duration-300 group-focus-within:text-eco-lime" />
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                autoComplete="username"
                required
                className="w-full rounded-xl border border-eco-border bg-eco-navy-deep/50 py-3.5 pr-4 pl-11 text-eco-white outline-none transition-all duration-300 placeholder:text-white/30 focus:border-eco-lime/60 focus:bg-eco-navy-deep/70 focus:shadow-[0_0_0_3px_rgba(118,188,33,0.15)]"
                placeholder="Seu nome"
              />
            </div>
          </motion.label>

          <motion.label
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.45, duration: 0.45 }}
            className="block space-y-2"
          >
            <span className="text-xs font-medium tracking-wide text-eco-mist uppercase">
              Senha
            </span>
            <div className="group relative">
              <FiLock className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-eco-mist transition-colors duration-300 group-focus-within:text-eco-lime" />
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete="current-password"
                required
                className="w-full rounded-xl border border-eco-border bg-eco-navy-deep/50 py-3.5 pr-4 pl-11 text-eco-white outline-none transition-all duration-300 placeholder:text-white/30 focus:border-eco-lime/60 focus:bg-eco-navy-deep/70 focus:shadow-[0_0_0_3px_rgba(118,188,33,0.15)]"
                placeholder="••••••••"
              />
            </div>
          </motion.label>

          <AnimatePresence mode="wait">
            {erro ? (
              <motion.div
                key="erro"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 overflow-hidden text-sm text-red-300"
              >
                <FiAlertCircle className="shrink-0" />
                <span>{erro}</span>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <motion.button
            type="submit"
            disabled={carregando}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.45 }}
            whileHover={{ scale: carregando ? 1 : 1.015 }}
            whileTap={{ scale: carregando ? 1 : 0.985 }}
            className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-eco-lime px-5 py-3.5 font-semibold tracking-wide text-eco-navy-deep transition-colors duration-300 hover:bg-eco-lime-bright disabled:cursor-not-allowed disabled:opacity-70"
          >
            <span className="absolute inset-0 translate-x-[-120%] bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-[120%]" />
            {carregando ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-eco-navy-deep/30 border-t-eco-navy-deep" />
                Entrando...
              </span>
            ) : (
              <>
                Login
                <FiArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
              </>
            )}
          </motion.button>
        </motion.form>
      </motion.div>
    </div>
  );
}
