import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InAppBrowserNotice } from "@/components/nexo/InAppBrowserNotice";

describe("InAppBrowserNotice", () => {
  it("stays hidden in a regular browser", () => {
    const { container } = render(<InAppBrowserNotice browser={null} onCopy={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("names the app the visitor is using and tells them where to open the link", () => {
    render(<InAppBrowserNotice browser="instagram" onCopy={() => {}} />);

    expect(screen.getByRole("status")).toHaveTextContent(/Instagram/i);
    expect(screen.getByText(/escolha “Abrir no Safari”/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Copiar link/i })).toBeInTheDocument();
  });

  it("copies the link on request", () => {
    const onCopy = vi.fn();
    render(<InAppBrowserNotice browser="whatsapp" onCopy={onCopy} />);

    fireEvent.click(screen.getByRole("button", { name: /Copiar link/i }));

    expect(onCopy).toHaveBeenCalledTimes(1);
  });
});
