"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent } from "react";
import WayfinderChat from "./WayfinderChat";
import { readSessionId, subscribeSessionId } from "./chat-session";

export default function WayfinderDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const hasSavedChat = useSyncExternalStore(subscribeSessionId, readSessionId, () => undefined) !== undefined;
  const [isExpanded, setIsExpanded] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    const trigger = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      trigger?.focus();
    };
  }, [isOpen]);

  function keepFocusInDialog(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;

    const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusableElements?.length) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setHasOpened(true);
          setIsOpen(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        hidden={isOpen}
        className="group fixed bottom-5 right-5 z-40 inline-flex min-h-[4.5rem] max-w-[calc(100vw-2.5rem)] items-center gap-4 border border-white/15 bg-[#39483d] px-5 py-3.5 text-left text-white shadow-[0_16px_40px_rgba(31,42,33,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4b5c4d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#84927f] sm:bottom-7 sm:right-7 sm:px-6 sm:py-4"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
            <path d="m12 3 1.7 6.1L20 11l-6.3 1.9L12 19l-1.7-6.1L4 11l6.3-1.9L12 3Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
            <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" fill="currentColor" />
          </svg>
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[10px] font-medium uppercase tracking-[0.16em] text-white/70">{hasSavedChat ? "Pick up where you left off" : "Plan your kit"}</span>
          <span className="mt-1 block truncate text-sm font-medium tracking-[0.01em]">{hasSavedChat ? "Continue your chat" : "Chat with Wayfinder"}</span>
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="ml-1 size-5 shrink-0 transition-transform group-hover:translate-x-1">
          <path d="M3.5 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </button>

      <div hidden={!isOpen} className="fixed inset-0 z-50">
        <button
          type="button"
          aria-label="Close Wayfinder"
          onClick={() => setIsOpen(false)}
          className="absolute inset-0 h-full w-full cursor-default bg-[#1a211c]/45 backdrop-blur-[2px]"
        />
        <aside
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="wayfinder-title"
          onKeyDown={keepFocusInDialog}
          className={`absolute flex h-full w-full flex-col bg-[#f7f6f2] shadow-2xl ${isExpanded ? "inset-0 md:inset-4 md:h-auto md:w-auto" : "inset-0 md:inset-y-0 md:right-0 md:left-auto md:w-[min(100%,500px)]"}`}
        >
          <header className="flex items-center justify-between border-b border-[#e5e3dc] px-5 py-5 sm:px-7">
            <a href="#" aria-label="Wayfell home" className="flex items-center gap-2">
              <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="size-6 text-[#596b5d]">
                <path d="M4 23.5 13.4 8l5.2 8.1L22.4 10 29 23.5H4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="m10.5 23.5 4.1-6.7 4.2 6.7" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
              <span className="font-serif text-xl tracking-[-0.06em]">wayfell</span>
              <span className="mx-1 h-4 w-px bg-[#d6d5ce]" />
              <span className="text-[9px] uppercase tracking-[0.17em] text-[#5a6058]">Wayfinder</span>
            </a>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={isExpanded ? "Restore chat size" : "Expand chat"}
                title={isExpanded ? "Restore chat size" : "Expand chat"}
                aria-pressed={isExpanded}
                onClick={() => setIsExpanded((expanded) => !expanded)}
                className="grid size-9 place-items-center rounded-full border border-[#deddd5] text-[#565b53] transition-colors hover:bg-[#eeede7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#84927f]"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                  {isExpanded ? (
                    <path d="M7 3v4H3m14 0h-4V3m0 14v-4h4M3 13h4v4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  ) : (
                    <path d="M3 7V3h4m6 0h4v4m0 6v4h-4m-6 0H3v-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                </svg>
              </button>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close Wayfinder"
                onClick={() => setIsOpen(false)}
                className="grid size-9 place-items-center rounded-full border border-[#deddd5] text-[#565b53] transition-colors hover:bg-[#eeede7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#84927f]"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                  <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </header>

          <div className="flex min-h-0 flex-1 flex-col px-5 pb-5 pt-7 sm:px-7 sm:pt-9">
            <div className="mb-4">
              <p className="mb-3 text-[9px] uppercase tracking-[0.2em] text-[#5a6058]">Your kit, thoughtfully considered</p>
              <h2 id="wayfinder-title" className="font-serif text-4xl tracking-[-0.055em] text-[#292e29]">Let&apos;s find your way.</h2>
              <p className="mt-3 max-w-sm text-[13px] leading-6 text-[#5a6058]">
                A few details about where you&apos;re going, and we&apos;ll help you get ready.
              </p>
            </div>
            {hasOpened && <WayfinderChat onNavigate={() => setIsOpen(false)} />}
          </div>
        </aside>
      </div>
    </>
  );
}
