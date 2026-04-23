import { logoutAction } from "@/actions/auth";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className="btn-secondary px-4 py-2.5"
      >
        <LogOut className="h-4 w-4" />
        Выйти
      </button>
    </form>
  );
}
