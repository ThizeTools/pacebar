import { Button } from "@/components/ui/button"
import { useAccountLogin } from "@/hooks/app/use-account-login"

export function ClaudeSignIn({ accountId }: { accountId: string }) {
  // The panel refreshes through accounts:changed even when the browser hides it.
  const { login, begin, cancel } = useAccountLogin()
  const pending = login?.status === "starting" || login?.status === "waiting"

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      {pending ? (
        <>
          <span role="status">Waiting for browser…</span>
          <Button size="xs" variant="outline" onClick={() => void cancel()}>Cancel</Button>
        </>
      ) : (
        <>
          <span role="alert" className="text-destructive">{login?.message ?? "Session expired"}</span>
          <Button size="xs" onClick={() => void begin({ id: "claude", name: "Claude" }, accountId)}>
            Sign in again
          </Button>
        </>
      )}
    </div>
  )
}
