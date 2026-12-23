/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { bootWhenReady, imageUrlsIn, loadImage, preloadImages, urlsInMarkup } from "./preload";

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe("picture addresses", () => {
  it("reads img src, inline backgrounds and markup, and skips data urls", () => {
    const root = document.createElement("div");
    root.innerHTML =
      '<img src="/fox.webp"><img src="data:image/gif;base64,abc"><span style="background-image: url(&quot;/hat.webp&quot;)"></span>';
    root.style.setProperty("--pic", 'url("/scene.webp")');
    expect(imageUrlsIn(root).sort()).toEqual(["/fox.webp", "/hat.webp", "/scene.webp"].sort());
    expect(urlsInMarkup('<img class="art-img" src="/bed.webp" alt="">')).toEqual(["/bed.webp"]);
  });
});

describe("loadImage", () => {
  it("resolves a picture the environment cannot fetch, so a game can still start", async () => {
    const img = await loadImage("/missing.webp", 50);
    expect(img).toBeInstanceOf(HTMLImageElement);
    expect(img.src).toContain("/missing.webp");
  });

  it("decodes each address once", async () => {
    let created = 0;
    const Real = window.Image;
    class CountingImage extends Real {
      constructor() {
        super();
        created += 1;
      }
    }
    vi.stubGlobal("Image", CountingImage);
    try {
      await preloadImages(["/a.webp", "/a.webp", "/b.webp"], 50);
      expect(created).toBe(2);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("bootWhenReady", () => {
  it("covers the host only while pictures are on the way, then lets the child play", async () => {
    vi.useFakeTimers();
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = '<img src="/fox.webp"><p class="keep">Игра</p>';
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const done = bootWhenReady(host, ["/coat.webp"], gate);
    expect(host.classList.contains("is-booting")).toBe(true);
    expect(host.getAttribute("aria-busy")).toBe("true");
    expect(host.querySelector(".boot")).toBeNull();

    await vi.advanceTimersByTimeAsync(200);
    expect(host.querySelector(".boot__text")?.textContent).toBe("Секундочку…");
    expect(host.querySelector(".keep")?.textContent).toBe("Игра");

    release();
    await done;
    expect(host.classList.contains("is-booting")).toBe(false);
    expect(host.querySelector(".boot")).toBeNull();
    expect(host.getAttribute("aria-busy")).toBeNull();
  });

  it("does not cover a screen that has no pictures", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.append(document.createElement("p"));
    await bootWhenReady(host);
    expect(host.classList.contains("is-booting")).toBe(false);
    expect(host.querySelector(".boot")).toBeNull();
  });

  it("a failing extra wait still uncovers the host and never rejects", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = '<img src="/fox.webp">';
    const done = bootWhenReady(host, [], Promise.reject(new Error("broken file")));
    await expect(done).resolves.toBeUndefined();
    expect(host.classList.contains("is-booting")).toBe(false);
    expect(host.getAttribute("aria-busy")).toBeNull();
    expect(host.querySelector(".boot")).toBeNull();
  });

  it("a failing extra wait escapes no unhandled rejection when the caller never awaits", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      const host = document.body.appendChild(document.createElement("div"));
      host.innerHTML = '<img src="/fox.webp">';
      // Так делает список уровней: берёт только stop, сам промис не ждёт.
      bootWhenReady(host, [], Promise.reject(new Error("broken file")));
      await new Promise((r) => setTimeout(r, 20));
      expect(unhandled).not.toHaveBeenCalled();
      expect(host.classList.contains("is-booting")).toBe(false);
      expect(host.getAttribute("aria-busy")).toBeNull();
      expect(host.querySelector(".boot")).toBeNull();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });

  it("stop() uncovers the host even while the extra wait is still pending, and a late failure changes nothing", async () => {
    vi.useFakeTimers();
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = '<img src="/fox.webp">';
    let fail: (error: Error) => void = () => {};
    const also = new Promise<unknown>((_, reject) => {
      fail = reject;
    });
    const done = bootWhenReady(host, [], also);
    expect(host.classList.contains("is-booting")).toBe(true);
    expect(host.getAttribute("aria-busy")).toBe("true");
    await vi.advanceTimersByTimeAsync(200);
    expect(host.querySelector(".boot")).not.toBeNull();
    done.stop();
    expect(host.classList.contains("is-booting")).toBe(false);
    expect(host.getAttribute("aria-busy")).toBeNull();
    expect(host.querySelector(".boot")).toBeNull();
    fail(new Error("late failure"));
    await expect(done).resolves.toBeUndefined();
    expect(host.classList.contains("is-booting")).toBe(false);
    expect(host.getAttribute("aria-busy")).toBeNull();
  });
});
