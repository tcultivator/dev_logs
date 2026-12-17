import { CredentialsSignin } from "next-auth";

/** Safe codes returned to the user selection screen. */
export class LoginError extends CredentialsSignin {
  constructor(code: string) {
    super();
    this.code = code;
  }
}

export function loginErrorMessage(code: string | undefined) {
  switch (code) {
    case "invalid_user":
      return "That user is no longer available. Pick someone else.";
    default:
      return "Could not switch to that user.";
  }
}
