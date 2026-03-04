import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

function Hello({ name }: { name: string }) {
  return <h1>Hello, {name}!</h1>;
}

describe("Sample Test", () => {
  it("renders greeting message", () => {
    render(<Hello name="World" />);
    expect(screen.getByText("Hello, World!")).toBeInTheDocument();
  });
});
