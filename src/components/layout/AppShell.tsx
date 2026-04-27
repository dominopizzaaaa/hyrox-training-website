import Navbar from "./Navbar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0f] via-[#0f0f1a] to-[#1a0a00]">
      <Navbar />
      <main className="pt-16 min-h-screen">{children}</main>
    </div>
  );
}
