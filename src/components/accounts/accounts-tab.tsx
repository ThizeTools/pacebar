import { useState } from "react"
import { AccountList } from "@/components/accounts/account-list"
import { AddAccountPicker } from "@/components/accounts/add-account-picker"
import { ApiKeyForm } from "@/components/accounts/api-key-form"
import { LoginDialog } from "@/components/accounts/login-dialog"
import { SettingsGroup, SettingsPageHeader } from "@/components/settings/settings-ui"
import { Button } from "@/components/ui/button"
import { useAccountLogin } from "@/hooks/app/use-account-login"
import { useAccounts } from "@/hooks/app/use-accounts"
import type { AccountProvider } from "@/lib/accounts"

/** Settings → Accounts: list, add (browser, device code or API key), rename, remove. */
export function AccountsTab() {
  const { accounts, providers, error, refresh } = useAccounts()
  const { login, begin, cancel } = useAccountLogin(refresh)
  const [target, setTarget] = useState<string>()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [apiKeyProvider, setApiKeyProvider] = useState<AccountProvider | null>(null)

  const handlePick = (provider: AccountProvider) => {
    setTarget(undefined)
    setPickerOpen(false)
    if (provider.kind === "api-key") setApiKeyProvider(provider)
    else void begin(provider)
  }

  return (
    <section>
      <SettingsPageHeader
        title="Accounts"
        description="Sign in to the services you use"
        action={
          <Button type="button" size="sm" disabled={providers === null} onClick={() => setPickerOpen(true)}>
            Add account
          </Button>
        }
      />

      {error ? (
        <SettingsGroup>
          <div className="flex min-h-11 items-center gap-2 px-3.5 py-2">
            <p role="alert" className="text-[13px] text-destructive">Failed to load accounts</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
              Retry
            </Button>
          </div>
        </SettingsGroup>
      ) : null}

      {accounts && providers ? (
        accounts.length === 0 ? (
          <SettingsGroup>
            <p className="flex min-h-11 items-center px-3.5 py-2 text-[13px] text-muted-foreground">No accounts yet</p>
          </SettingsGroup>
        ) : (
          <AccountList accounts={accounts} providers={providers} onSignIn={(provider, id) => {
            setTarget(id)
            void begin(provider, id)
          }} />
        )
      ) : error ? null : (
        <SettingsGroup>
          <p className="flex min-h-11 items-center px-3.5 py-2 text-[13px] text-muted-foreground">Loading accounts...</p>
        </SettingsGroup>
      )}

      {pickerOpen && providers ? (
        <AddAccountPicker providers={providers} onPick={handlePick} onClose={() => setPickerOpen(false)} />
      ) : null}
      {login ? (
        <LoginDialog
          login={login}
          onCancel={() => void cancel()}
          onRetry={() => void begin(login.provider, target)}
        />
      ) : null}
      {apiKeyProvider ? (
        <ApiKeyForm
          provider={apiKeyProvider}
          onSaved={() => {
            setApiKeyProvider(null)
            void refresh()
          }}
          onCancel={() => setApiKeyProvider(null)}
        />
      ) : null}
    </section>
  )
}
