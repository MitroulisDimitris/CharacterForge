// Who is logged in, at the foot of the sidebar, with "Log out" in the "⋯" menu. Name and password: Settings → Account.
import { MoreMenu } from "./Hero";

export type Account = { name: string; email: string; onLogout: () => void };

export function AccountRow({ account }: { account: Account }) {
  return (
    <div className="account-row" title={account.email}>
      <span className="account-initial" aria-hidden="true">
        {account.name.trim().charAt(0).toUpperCase() || "?"}
      </span>
      <span className="account-name">{account.name}</span>
      <MoreMenu label="Account">
        <button type="button" onClick={account.onLogout}>
          Log out
        </button>
      </MoreMenu>
    </div>
  );
}
