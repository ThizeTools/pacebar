import { AccountRow } from "@/components/accounts/account-row"
import { SettingsGroup } from "@/components/settings/settings-ui"
import { ProviderIcon } from "@/components/accounts/provider-icon"
import type { Account, AccountProvider } from "@/lib/accounts"

type AccountListProps = {
  accounts: Account[]
  providers: AccountProvider[]
}

function groupByProvider(accounts: Account[]): { providerId: string; accounts: Account[] }[] {
  const groups = new Map<string, Account[]>()
  for (const account of accounts) {
    const group = groups.get(account.provider)
    if (group) group.push(account)
    else groups.set(account.provider, [account])
  }
  return Array.from(groups, ([providerId, items]) => ({ providerId, accounts: items }))
}

/** Accounts grouped under their provider. */
export function AccountList({ accounts, providers }: AccountListProps) {
  return (
    <>
      {groupByProvider(accounts).map(({ providerId, accounts: items }) => {
        const provider = providers.find((candidate) => candidate.id === providerId)
        return (
          <SettingsGroup
            key={providerId}
            title={
              <span className="flex items-center gap-2">
                {provider ? (
                  <ProviderIcon iconUrl={provider.iconUrl} brandColor={provider.brandColor} className="size-4" />
                ) : null}
                <span>{provider?.name ?? providerId}</span>
              </span>
            }
          >
            {items.map((account) => (
              <AccountRow key={account.id} account={account} />
            ))}
          </SettingsGroup>
        )
      })}
    </>
  )
}
