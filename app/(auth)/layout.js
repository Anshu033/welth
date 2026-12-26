import { Logo } from "@/components/app/primitives";

const AuthLayout = ({ children }) => (
  <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background p-4">
    <Logo />
    {children}
  </main>
);

export default AuthLayout;
