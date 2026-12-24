"use client";

import { useState, type FormEvent } from "react";
import { useEveAgent } from "eve/react";
import Image from "next/image";
import Link from "next/link";
import { products } from "../data/products";
import { readSessionId, saveSessionId } from "./chat-session";

const examplePrompts = [
  "Walking in the Lake District in March",
  "First wild camping trip in Scotland",
  "A week of summer hiking in the Alps",
];

const toolProgress: Record<string, string> = {
  searchCatalogue: "Checking the catalogue...",
  getOrderHistory: "Looking at your past orders...",
  getDeliveryEstimate: "Checking delivery...",
  lookupPolicy: "Looking up our policies...",
};

function renderMessageText(text: string) {
  return text.split(/(\*\*[\s\S]+?\*\*)/g).map((segment, index) =>
    segment.startsWith("**") && segment.endsWith("**")
      ? <strong key={index}>{segment.slice(2, -2)}</strong>
      : segment,
  );
}

/** Mounted by the drawer on first open, so it only ever runs in the browser. */
export default function WayfinderChat({ onNavigate }: { onNavigate: () => void }) {
  const [savedSessionId, setSavedSessionId] = useState(readSessionId);

  function forgetSession() {
    saveSessionId(undefined);
    setSavedSessionId(undefined);
  }

  return (
    <Conversation
      key={savedSessionId ?? "new"}
      savedSessionId={savedSessionId}
      onGone={forgetSession}
      onNavigate={onNavigate}
    />
  );
}

function Conversation({
  savedSessionId,
  onGone,
  onNavigate,
}: {
  savedSessionId: string | undefined;
  onGone: () => void;
  onNavigate: () => void;
}) {
  const [input, setInput] = useState("");
  // Decision: the server owns the conversation. The browser keeps only the session
  // ID; a refresh replays the messages from eve and rejoins a reply in progress.
  const agent = useEveAgent({
    ...(savedSessionId
      ? { initialSession: { sessionId: savedSessionId, streamIndex: 0 }, resume: true }
      : {}),
    onSessionChange: (session) => saveSessionId(session?.sessionId),
    // eve retries a 404 for about 40 seconds, in case a new session is not visible
    // yet. For a saved one it means expired, or created by another visitor.
    fetch: async (request, init) => {
      const response = await fetch(request, init);
      const url = request instanceof Request ? request.url : String(request);
      if (savedSessionId && response.status === 404 && url.includes(savedSessionId)) onGone();
      return response;
    },
  });
  const { messages, status, error, send, newSession } = agent;
  const isResuming = status === "resuming";
  const isBusy = status !== "idle";

  const latestUserMessageIndex = messages.reduce(
    (latestIndex, message, index) => message.role === "user" ? index : latestIndex,
    -1,
  );
  const latestAssistantParts = messages
    .slice(latestUserMessageIndex + 1)
    .filter((message) => message.role === "assistant")
    .flatMap((message) => message.parts);
  const hasAssistantText = latestAssistantParts.some(
    (part) => part.type === "text" && part.text.length > 0,
  );
  const latestTool = latestAssistantParts.findLast((part) => part.type === "tool");
  const progressLabel = isResuming
    ? "Picking up where you left off..."
    : !isBusy || hasAssistantText
      ? undefined
      : latestTool?.type !== "tool"
        ? "Thinking..."
        : latestTool.state !== "completed"
          ? toolProgress[latestTool.name] ?? "Thinking..."
          : latestTool.name === "searchCatalogue"
            ? "Putting your answer together..."
            : "Writing your reply...";

  const hasRecommendation = messages.some((message) =>
    message.role === "assistant"
    && products.some((product) =>
      message.parts
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join("\n")
        .toLowerCase()
        .includes(product.name.toLowerCase()),
    ),
  );
  const progress = hasRecommendation
    ? 4
    : Math.min(messages.filter((message) => message.role === "user").length, 3);

  function submitMessage(text: string) {
    const message = text.trim();
    if (!message || isBusy) return;
    setInput("");
    // A failed send also arrives as `error`, which is shown below.
    send(message).catch(() => {});
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitMessage(input);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {messages.length > 0 && (
        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between text-[9px] font-medium uppercase tracking-[0.15em] text-[#5a6058]">
            <span>Planning your kit</span>
            <span className="flex items-center gap-3">
              <span aria-live="polite" aria-atomic="true">{progress} of 4</span>
              <button
                type="button"
                onClick={newSession}
                disabled={isBusy}
                className="uppercase tracking-[0.15em] underline underline-offset-4 transition-colors hover:text-[#292e29] disabled:opacity-50"
              >
                Start over
              </button>
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Kit planning progress"
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuenow={progress}
            className="grid grid-cols-4 gap-1"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <span
                key={index}
                aria-hidden="true"
                className={`h-[2px] ${index < progress ? "bg-[#687766]" : "bg-[#deded6]"}`}
              />
            ))}
          </div>
        </div>
      )}

      <div
        aria-live="polite"
        className={`min-h-0 flex-1 overflow-y-auto ${messages.length === 0 && !isResuming ? "pt-1" : "space-y-4 border-y border-[#e5e3dc] py-5"}`}
      >
        {messages.length === 0 && !isResuming ? (
          <div className="flex flex-col">
            <p className="mb-3 text-[9px] uppercase tracking-[0.17em] text-[#5a6058]">A good place to start</p>
            <div className="space-y-2.5">
              {examplePrompts.map((prompt) => (
                <button
                  type="button"
                  key={prompt}
                  disabled={isBusy}
                  onClick={() => submitMessage(prompt)}
                  className="group flex w-full items-center justify-between gap-4 border border-[#e1dfd7] bg-[#f3f2ed] px-4 py-3.5 text-left text-[12px] leading-5 text-[#555a51] transition-colors hover:border-[#aab0a3] hover:bg-[#eeeee7] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>{prompt}</span>
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 shrink-0 text-[#8b9085] transition-transform group-hover:translate-x-0.5">
                    <path d="M3.5 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.3" />
                  </svg>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((message, messageIndex) => {
              const messageText = message.parts
                .filter((part) => part.type === "text")
                .map((part) => part.text)
                .join("\n");
              const previousUserMessage = message.role === "assistant"
                ? messages
                  .slice(0, messageIndex)
                  .reverse()
                  .find((previousMessage) => previousMessage.role === "user")
                : undefined;
              const userText = previousUserMessage?.parts
                .filter((part) => part.type === "text")
                .map((part) => part.text)
                .join("\n")
                .toLowerCase() ?? "";
              const requestedProducts = products
                .filter((product) => userText.includes(product.name.toLowerCase()))
                .sort((first, second) =>
                  userText.indexOf(first.name.toLowerCase())
                  - userText.indexOf(second.name.toLowerCase()),
                );
              const recommendedProducts = message.role === "assistant"
                ? products
                  .filter((product) => messageText.toLowerCase().includes(product.name.toLowerCase()))
                  .sort((first, second) =>
                    messageText.toLowerCase().indexOf(first.name.toLowerCase())
                    - messageText.toLowerCase().indexOf(second.name.toLowerCase()),
                  )
                : [];
              const requestedProductIds = new Set(requestedProducts.map((product) => product.id));
              const mentionedProducts = [
                ...requestedProducts,
                ...recommendedProducts.filter((product) => !requestedProductIds.has(product.id)),
              ];

              // Nothing to show yet; the activity line below covers this moment.
              if (message.role === "assistant" && !messageText) return null;

              return (
                <div
                  key={message.id}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[88%] ${message.role === "user" ? "bg-[#e9e9e2] px-4 py-3 text-[#383d37]" : "text-[#424840]"}`}>
                    <p className="mb-1.5 text-[8px] uppercase tracking-[0.17em] text-[#5a6058]">
                      {message.role === "user" ? "You" : "Wayfinder"}
                    </p>
                    {message.parts.map((part, index) =>
                      part.type === "text" ? (
                        <p key={part.id ?? `${message.id}-${index}`} className="whitespace-pre-wrap text-[13px] leading-6">
                          {renderMessageText(part.text)}
                        </p>
                      ) : null,
                    )}
                    {mentionedProducts.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {mentionedProducts.map((product) => (
                          <Link
                            key={product.id}
                            href={`/products/${product.id}`}
                            onClick={onNavigate}
                            className="flex items-center gap-3 border border-[#e1dfd7] bg-white/80 p-2 transition-colors hover:border-[#9ca797] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#84927f]"
                          >
                            <Image
                              src={product.image}
                              alt=""
                              width={56}
                              height={56}
                              className="size-14 shrink-0 object-cover"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[8px] uppercase tracking-[0.13em] text-[#5a6058]">{product.category}</span>
                              <span className="mt-1 block text-[11px] font-medium leading-4 text-[#343a33]">{product.name}</span>
                            </span>
                            <span className="shrink-0 text-[10px] text-[#565b53]">{product.price}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {progressLabel && (
              <div className="flex items-center gap-2 text-[10px] text-[#858a80]" role="status">
                <span className="flex gap-1">
                  <span className="size-1 rounded-full bg-[#788575]" />
                  <span className="size-1 rounded-full bg-[#788575]" />
                  <span className="size-1 rounded-full bg-[#788575]" />
                </span>
                {progressLabel}
              </div>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="border border-[#dbc9bf] bg-[#f6ede8] px-3 py-2 text-[11px] leading-5 text-[#765b4d]">
            Wayfinder couldn&apos;t respond: {error.message}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4">
        <label htmlFor="wayfinder-message" className="sr-only">Message Wayfinder</label>
        <div className="flex items-center gap-2 border border-[#dcdad2] bg-white/70 p-1.5 pl-4 transition-colors focus-within:border-[#8d9989]">
          <input
            id="wayfinder-message"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Tell us where you're headed..."
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-2 text-[12px] text-[#343a33] outline-none placeholder:text-[#5a6058]"
          />
          <button
            type="submit"
            disabled={!input.trim() || isBusy}
            aria-label="Send message"
            className="grid size-9 shrink-0 place-items-center bg-[#39483d] text-white transition-colors hover:bg-[#4b5c4d] disabled:cursor-not-allowed disabled:bg-[#c7c9c1]"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
              <path d="M3.5 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </div>
        <p className="mt-3 text-center text-[8px] uppercase tracking-[0.13em] text-[#5a6058]">Thoughtful recommendations, never a hard sell.</p>
      </form>
    </div>
  );
}
