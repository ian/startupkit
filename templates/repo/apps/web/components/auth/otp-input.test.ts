import type { KeyboardEvent, ReactElement } from "react";
import { expect, it, vi } from "vitest";
import { OtpInput } from "./otp-input";

vi.mock("react", async (importOriginal) => ({
  ...await importOriginal<typeof import("react")>(),
  useRef: () => ({ current: null }),
}));

it("does not prevent the surrounding form from handling Enter", () => {
  const wrapper: ReactElement<{ onKeyDown: (event: KeyboardEvent) => void }> =
    OtpInput({ value: "123456", onChange: vi.fn() });
  const preventDefault = vi.fn();

  wrapper.props.onKeyDown({ key: "Enter", preventDefault } as unknown as KeyboardEvent);

  expect(preventDefault).not.toHaveBeenCalled();
});
