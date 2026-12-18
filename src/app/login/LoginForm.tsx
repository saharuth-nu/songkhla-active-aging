"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"

type Props = {
  next?: string
}

type MeResponse = { data?: { role?: string }; error?: string }

// Only allow same-origin relative paths to avoid open redirects
function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null
}

export function LoginForm({ next }: Props) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)

    const form = new FormData(event.currentTarget)
    const email = String(form.get("email") ?? "").trim()
    const password = String(form.get("password") ?? "")

    try {
      const loginRes = await fetch("/api/auth/login", {
        body: JSON.stringify({ email, password }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })

      if (!loginRes.ok) {
        setError(
          loginRes.status === 401
            ? "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
            : loginRes.status === 400
              ? "กรุณากรอกอีเมลให้ถูกต้องและกรอกรหัสผ่าน"
              : "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
        )
        return
      }

      const meRes = await fetch("/api/auth/me")
      const me: MeResponse = await meRes.json().catch(() => ({}))

      if (!meRes.ok || !me.data) {
        // Signed in to Supabase Auth but no profile row in our users table
        await fetch("/api/auth/logout", { method: "POST" })
        setError("ไม่พบข้อมูลผู้ใช้ในระบบ กรุณาติดต่อผู้ดูแลโครงการ")
        return
      }

      const home = me.data.role === "admin" ? "/admin/dashboard" : "/viewer/dashboard"
      router.push(safeNext(next) ?? home)
      router.refresh()
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง")
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="login-form" onSubmit={onSubmit}>
      {error ? (
        <p className="login-feedback" role="alert">
          {error}
        </p>
      ) : null}
      <label>
        อีเมล
        <input autoComplete="username" name="email" required type="email" />
      </label>
      <label>
        รหัสผ่าน
        <input autoComplete="current-password" name="password" required type="password" />
      </label>
      <button
        className="workspace-button workspace-button--primary"
        disabled={pending}
        type="submit"
      >
        {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
      </button>
    </form>
  )
}
