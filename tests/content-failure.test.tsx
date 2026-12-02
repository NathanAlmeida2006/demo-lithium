// @vitest-environment jsdom
import "./setup-dom.ts";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { click } from "./app-harness.tsx";

// O `import()` do conteúdo é um download: aqui ele cai uma vez, como numa conexão ruim.
it("explains a failed content download and recovers on retry", async () => {
  vi.resetModules();
  const real = await import("../src/data/repositories/content.ts");
  const load = vi
    .fn(real.CONTENT_LOADERS.hipertrofia)
    .mockRejectedValueOnce(new TypeError("offline"));
  vi.doMock("../src/data/repositories/content.ts", () => ({
    CONTENT_LOADERS: { hipertrofia: load },
  }));
  const { GuideScreen } = await import("../src/screens/kit/GuideScreen.jsx");
  render(<GuideScreen pillar="hipertrofia" destination="modulo-02-agachar" />);

  expect(
    await screen.findByText("O conteúdo não abriu. Confira a conexão e tente de novo."),
  ).toBeTruthy();
  await click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(await screen.findByRole("heading", { level: 1, name: "Agachar" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Tentar novamente" })).toBeNull();
  expect(load).toHaveBeenCalledTimes(2);
  vi.doUnmock("../src/data/repositories/content.ts");
});
