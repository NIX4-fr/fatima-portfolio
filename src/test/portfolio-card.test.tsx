import { beforeEach, describe, expect, it } from "vitest";
import { OPENING_MS, safeCardPage } from "@/components/portfolio/PortfolioCard";
import { criteria } from "@/data/portfolio";
import { PortfolioCard } from "@/components/portfolio/PortfolioCard";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import { vi } from "vitest";

describe("Interactive portfolio cards", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });
  it("opens each of the eleven envelopes on its own criterion", () => {
    const audio = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const onPage = vi.fn();
    render(<PortfolioCard page={0} onPage={onPage} />);
    fireEvent.click(screen.getByRole("button", { name: "إيقاف الحركة" }));
    const books = screen.getAllByRole("button", { name: /^فتح كتاب المعيار/ });
    expect(books).toHaveLength(11);
    books.forEach((book, index) => {
      fireEvent.click(book);
      expect(onPage).toHaveBeenLastCalledWith(index + 2);
    });
    cleanup(); audio.mockRestore();
  });
  it("plays a quiet chime only on opening an envelope and respects mute", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    render(<PortfolioCard page={0} onPage={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "إيقاف الحركة" }));
    expect(play.mock.instances.filter(item => item instanceof HTMLAudioElement)).toHaveLength(0);
    fireEvent.click(screen.getAllByRole("button", { name: /^فتح كتاب المعيار/ })[0]!);
    expect(play.mock.instances.filter(item => item instanceof HTMLAudioElement && !item.hasAttribute("data-testid"))).toHaveLength(1);
    expect(document.querySelector("audio")?.volume).toBe(.13);
    fireEvent.click(screen.getByRole("button", { name: "كتم النغمة" }));
    fireEvent.click(screen.getAllByRole("button", { name: /^فتح كتاب المعيار/ })[1]!);
    expect(play.mock.instances.filter(item => item instanceof HTMLAudioElement && !item.hasAttribute("data-testid"))).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "تشغيل النغمة" }));
    fireEvent.click(screen.getAllByRole("button", { name: /^فتح كتاب المعيار/ })[2]!);
    expect(play.mock.instances.filter(item => item instanceof HTMLAudioElement && !item.hasAttribute("data-testid"))).toHaveLength(2);
    cleanup(); play.mockRestore(); pause.mockRestore();
  });
  it("lets the visitor pause the playful teacher movement", () => {
    render(<PortfolioCard page={0} onPage={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "إيقاف الحركة" }));
    expect(screen.getByRole("button", { name: "تشغيل الحركة" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("roaming-teacher").closest(".library-stage")).toHaveClass("motion-paused");
    cleanup();
  });
  it("shows the selected criterion's simple impact measurement", () => {
    render(<PortfolioCard page={0} onPage={vi.fn()} />);
    const buttons = screen.getAllByRole("button", { name: /^فتح كتاب المعيار/ });
    buttons.forEach((button, index) => {
      fireEvent.focus(button);
      expect(screen.getByTestId("teacher-explanation")).toHaveTextContent(criteria[index]!.measure);
    });
    cleanup();
  });
  it("does not start the tour for reduced motion visitors", () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    render(<PortfolioCard page={0} onPage={vi.fn()} />);
    expect(screen.getByRole("button", { name: "تشغيل الحركة" })).toBeVisible();
    cleanup(); window.matchMedia = original;
  });
  it("plays each criterion narration only on a click and respects voice mute", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    render(<PortfolioCard page={0} onPage={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "إيقاف الحركة" }));
    const voice = screen.getByTestId("teacher-voice");
    expect(voice).not.toHaveAttribute("src");
    const buttons = screen.getAllByRole("button", { name: /^فتح كتاب المعيار/ });
    buttons.forEach((button, index) => {
      fireEvent.click(button);
      expect(voice.getAttribute("src")).toContain(`teacher-measure-${index + 1}.mp3`);
    });
    const count = play.mock.instances.filter(item => item === voice).length;
    expect(count).toBe(11);
    fireEvent.click(screen.getByRole("button", { name: "كتم صوت المعلمة" }));
    fireEvent.click(buttons[0]!);
    expect(play.mock.instances.filter(item => item === voice)).toHaveLength(count);
    cleanup(); play.mockRestore(); pause.mockRestore();
  });
  it("waits for the book opening before starting narration", () => {
    vi.useFakeTimers();
    const onPage = vi.fn();
    render(<PortfolioCard page={0} onPage={onPage} />);
    const voice = screen.getByTestId("teacher-voice");
    fireEvent.click(screen.getAllByRole("button", { name: /^فتح كتاب المعيار/ })[0]!);
    expect(onPage).not.toHaveBeenCalled();
    expect(voice).not.toHaveAttribute("src");
    act(() => vi.advanceTimersByTime(OPENING_MS - 1));
    expect(onPage).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onPage).toHaveBeenCalledWith(2);
    expect(voice.getAttribute("src")).toContain("teacher-measure-1.mp3");
    cleanup(); vi.useRealTimers();
  });
  it("opens after one quick tap without restarting on repeated clicks", () => {
    vi.useFakeTimers();
    const onPage = vi.fn();
    render(<PortfolioCard page={0} onPage={onPage} />);
    const book = screen.getByRole("button", { name: `فتح كتاب المعيار ١: ${criteria[0]!.title}` });
    fireEvent.click(book);
    expect(document.querySelectorAll(".original-contact-pulse")).toHaveLength(1);
    act(() => vi.advanceTimersByTime(300));
    fireEvent.click(book);
    act(() => vi.advanceTimersByTime(350));
    expect(onPage).toHaveBeenCalledExactlyOnceWith(2);
    expect(screen.getByTestId("teacher-voice").getAttribute("src")).toContain("teacher-measure-1.mp3");
    cleanup(); vi.useRealTimers();
  });
  it("shows the opened book's own barcode linking to its evidence", () => {
    criteria.forEach((item, index) => {
      render(<PortfolioCard page={index + 2} onPage={vi.fn()} />);
      expect(screen.getByRole("link", { name: `باركود ${item.title}: اضغطي لفتح الشواهد` })).toHaveAttribute("href", item.url);
      cleanup();
    });
  });
  it("keeps navigation between the cover and conclusion", () => {
    expect(safeCardPage(-1)).toBe(0);
    expect(safeCardPage(99)).toBe(13);
    expect(safeCardPage(NaN)).toBe(0);
  });
  it("includes all eleven criteria with their own evidence links", () => {
    expect(criteria).toHaveLength(11);
    expect(criteria.map(c => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(new Set(criteria.map(c => c.url)).size).toBe(11);
    expect(criteria.every(c => c.url.startsWith("https://drive.google.com/drive/folders/"))).toBe(true);
    expect(safeCardPage(2)).toBe(2);
    expect(safeCardPage(12)).toBe(12);
  });
});
