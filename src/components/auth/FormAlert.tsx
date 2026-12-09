import { cn } from "cn";

interface FormAlertProps {
  message: string;
  tone?: "error" | "success";
}

export function FormAlert({ message, tone = "error" }: FormAlertProps) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border px-3 py-2 text-sm",
        tone === "error"
          ? "border-destructive/40 bg-destructive/10 text-destructive"
          : "border-link/40 bg-link/10 text-link",
      )}
    >
      {message}
    </p>
  );
}
