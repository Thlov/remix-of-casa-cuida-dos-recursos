import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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
import { useInstall } from "@/hooks/use-install";

afterEach(() => {
  useInstall.setState({ installed: false });
});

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

  it("drops the install link once the app is installed", () => {
    useInstall.setState({ installed: true });
    render(<DesktopSidebar />);

    expect(screen.queryByRole("link", { name: /Instalar app/i })).not.toBeInTheDocument();
  });
});
