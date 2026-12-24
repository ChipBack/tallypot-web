import { ButtonLink } from "@/components/ui/button";
import { ChipRing } from "@/components/ui/chip-ring";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-6 pt-8 text-center">
      <ChipRing parts={4} filled={2} left={1} tone="quiet" className="w-32" />
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Page not found
        </h1>
        <p className="text-muted">Check the link and try again.</p>
      </div>
      <ButtonLink href="/" variant="secondary">
        Go to the start page
      </ButtonLink>
    </div>
  );
}
