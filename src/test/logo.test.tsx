import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Logo, LogoMark } from "@/components/nexo/Logo";

describe("Logo", () => {
  it("renders the house and the water drop without a background tile", () => {
    const { container } = render(<LogoMark />);
    const svg = container.querySelector("svg");

    expect(svg).not.toBeNull();
    expect(svg?.querySelector("rect")).toBeNull();
    expect(svg?.querySelectorAll("path")).toHaveLength(2);
  });

  it("keeps the NexoCasa wordmark", () => {
    render(<Logo />);
    expect(screen.getByText(/Nexo/)).toBeInTheDocument();
    expect(screen.getByText(/Casa/)).toBeInTheDocument();
  });
});
