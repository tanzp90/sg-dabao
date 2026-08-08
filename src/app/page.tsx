import { CreateSessionForm } from "@/components/CreateSessionForm";
import { JoinSessionForm } from "@/components/JoinSessionForm";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center px-4 py-16">
      <div className="mb-10 max-w-md text-center">
        <span className="text-4xl">🥢</span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-neutral-900">
          sg-dabao
        </h1>
        <p className="mt-2 text-neutral-600">
          Collate takeaway orders for hawker food. Start a session, share the
          link, and let everyone add their own order — add egg, add meat, no
          chili, whatever they like.
        </p>
      </div>

      <CreateSessionForm />

      <div className="my-8 flex w-full max-w-md items-center gap-3 text-xs text-neutral-400">
        <div className="h-px flex-1 bg-neutral-200" />
        already have a code?
        <div className="h-px flex-1 bg-neutral-200" />
      </div>

      <JoinSessionForm />
    </div>
  );
}
