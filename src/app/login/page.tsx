import { Suspense } from "react";
import AuthScreen from "@/components/AuthScreen";

export default function LoginPage() {
  return (
    <Suspense>
      <AuthScreen />
    </Suspense>
  );
}
