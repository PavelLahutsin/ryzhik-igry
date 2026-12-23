import { navigate } from "../router";
import { sound } from "../sound";
import { store, type Settings } from "../storage";
import { el } from "../ui/dom";
import { icon, type IconName } from "../ui/icons";
import { topbar } from "../ui/topbar";

/**
 * S7. Only what a child may change alone. Everything else lives behind S8.
 * Each switch shows its state three ways: label, colour, position.
 */
type ToggleKey = Extract<keyof Settings, "music" | "sounds" | "voice">;

const ROWS: { key: ToggleKey; label: string; icon: IconName }[] = [
  { key: "music", label: "Музыка", icon: "music" },
  { key: "sounds", label: "Звуки", icon: "sound" },
  { key: "voice", label: "Голос Рыжика", icon: "voice" },
];

export function renderSound(root: HTMLElement): () => void {
  const list = el("div", { class: "switch-list" });
  const view = el("div", { class: "screen" }, [
    topbar({ title: "Звук", onBack: () => navigate("/menu"), onHome: () => navigate("/menu") }),
    list,
    el("div", { class: "screen__footer" }, [
      el(
        "button",
        {
          class: "btn btn--ghost btn--wide",
          attrs: { type: "button" },
          on: { click: () => navigate("/gate/parent") },
        },
        [icon("lock", 22), el("span", { class: "btn__label", text: "Родителям" })],
      ),
    ]),
  ]);
  root.append(view);

  let disposed = false;
  let settings: Settings | null = null;
  /** Bumped on every local flip: a save that lands late must not undo a newer tap. */
  let revision = 0;

  const paint = (): void => {
    if (!settings) return;
    list.replaceChildren(
      ...ROWS.map((row) => {
        const on = settings?.[row.key] ?? false;
        return el(
          "button",
          {
            class: `switch-row${on ? " is-on" : ""}`,
            attrs: { type: "button", role: "switch", "aria-checked": String(on) },
            on: {
              click: () => {
                if (!settings) return;
                const next = !settings[row.key];
                // Flip at once: a second quick tap must invert this one, not
                // repeat it from a stale read while the save is in flight.
                settings[row.key] = next;
                const rev = ++revision;
                sound.configure(settings);
                sound.unlock();
                sound.play("tap");
                paint();
                void store.saveSettings({ [row.key]: next }).then((saved) => {
                  // A newer tap already owns the local state; its own save is
                  // queued after this one, so dropping this result loses nothing.
                  if (disposed || rev !== revision) return;
                  settings = saved;
                  paint();
                });
              },
            },
          },
          [
            el("span", { class: "switch-row__icon" }, [icon(row.icon, 28)]),
            el("span", { class: "switch-row__label", text: row.label }),
            el("span", { class: "switch-row__state", text: on ? "ВКЛ" : "ВЫКЛ" }),
            el("span", { class: "switch", attrs: { "aria-hidden": "true" } }),
          ],
        );
      }),
    );
  };

  void store.settings().then((loaded) => {
    if (disposed) return;
    settings = loaded;
    sound.configure(loaded);
    paint();
  });

  return () => {
    disposed = true;
  };
}
