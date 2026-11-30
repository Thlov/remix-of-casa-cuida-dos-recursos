import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...rest }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/" } }),
}));

import { DesktopSidebar } from "@/components/nexo/DesktopSidebar";

describe("DesktopSidebar", () => {
  it("offers the main navigation on desktop", () => {
    render(<DesktopSidebar />);

    for (const label of ["Início", "Histórico", "Módulos", "Ajustes"]) {
      expect(screen.getByRole("link", { name: new RegExp(label) })).toBeInTheDocument();
    }
  });

  it("links to the install page and summarizes the house status", () => {
    render(<DesktopSidebar />);

    expect(screen.getByRole("link", { name: /Instalar app/i })).toHaveAttribute("href", "/baixar");
    expect(
      screen.getByText(/Casa protegida|Aguardando conexão|Atenção|Emergência/),
    ).toBeInTheDocument();
  });
});
