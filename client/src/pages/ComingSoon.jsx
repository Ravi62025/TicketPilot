import { ShieldAlert } from "lucide-react";

export default function ComingSoon() {
  return (
    <div className="flex h-screen flex-col items-center justify-center text-center">
      <ShieldAlert className="w-16 h-16 text-slate-300 mb-6" />
      <h2 className="text-2xl font-bold text-brand-text mb-2">
        Coming soon
      </h2>
      <p className="text-slate-500 max-w-xs mx-auto">
        This page is under construction. Check back later.
      </p>
    </div>
  );
}
