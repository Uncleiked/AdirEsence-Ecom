"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import type { ShoppingAgentMessage as Message } from "@/lib/ai/shopping-agent";
import { useAuth, useClerk } from "@clerk/nextjs";
import { Sparkles, Send, Loader2, X, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { getChatFailure } from "@/lib/ai/chat-client";
import { useStorefrontMotion } from "@/components/storefront/MotionProvider";
import {
  useIsChatOpen,
  useChatActions,
  usePendingMessage,
} from "@/lib/store/chat-store-provider";

import {
  getMessageText,
  getToolParts,
  WelcomeScreen,
  MessageBubble,
  ToolCallUI,
} from "./chat";

export function ChatSheet() {
  const isOpen = useIsChatOpen();
  const { closeChat, clearPendingMessage } = useChatActions();
  const pendingMessage = usePendingMessage();
  const { isSignedIn } = useAuth();
  const { openSignIn } = useClerk();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { enabled } = useStorefrontMotion();

  const {
    messages,
    sendMessage,
    status,
    error,
    regenerate,
    clearError,
    setMessages,
  } = useChat<Message>();
  const isLoading = status === "streaming" || status === "submitted";
  const sendChatMessage = useCallback(
    (message: { text: string }) => {
      if (!isSignedIn) {
        closeChat();
        void openSignIn();
        return;
      }
      clearError();
      void sendMessage(message);
    },
    [isSignedIn, openSignIn, clearError, sendMessage, closeChat],
  );

  // Auto-scroll to bottom when new messages arrive or streaming updates
  // biome-ignore lint/correctness/useExhaustiveDependencies: trigger scroll on message/loading changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: enabled ? "smooth" : "auto",
      block: "end",
    });
  }, [messages, isLoading, enabled]);

  useEffect(() => {
    if (!isOpen) return;
    const viewport = window.visualViewport;
    const resize = () => {
      panel.current?.style.setProperty(
        "--chat-viewport-height",
        `${viewport?.height ?? window.innerHeight}px`,
      );
      panel.current?.style.setProperty(
        "--chat-viewport-top",
        `${viewport?.offsetTop ?? 0}px`,
      );
    };
    resize();
    const frame = requestAnimationFrame(resize);
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      window.removeEventListener("resize", resize);
    };
  }, [isOpen]);

  // Handle pending message - send it when chat opens
  useEffect(() => {
    if (isOpen && pendingMessage && !isLoading && isSignedIn) {
      clearError();
      sendMessage({ text: pendingMessage });
      clearPendingMessage();
    }
  }, [
    isOpen,
    pendingMessage,
    isLoading,
    isSignedIn,
    sendMessage,
    clearPendingMessage,
    clearError,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    sendChatMessage({ text: input });
    if (isSignedIn) setInput("");
  };

  if (!isOpen) return null;
  const failure = error ? getChatFailure(error) : null;

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeChat();
      }}
    >
      <SheetContent
        ref={panel}
        className="sf-chat gap-0"
        showCloseButton={false}
      >
        <SheetDescription className="sr-only">
          Find Adire pieces, get sizing help, and check your orders.
        </SheetDescription>
        {/* Header */}
        <header className="shrink-0 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex h-16 items-center justify-between px-6">
            <SheetTitle className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-5 w-5 text-orange-500" />
              Shopping Assistant
            </SheetTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={closeChat}
              aria-label="Close shopping assistant"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Messages */}
        <div className="sf-chat-messages min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          {messages.length === 0 ? (
            <WelcomeScreen
              onSuggestionClick={sendChatMessage}
              isSignedIn={isSignedIn ?? false}
              onSignIn={closeChat}
            />
          ) : (
            <div className="space-y-4">
              {messages.map((message: Message) => {
                const content = getMessageText(message);
                const toolParts = getToolParts(message);
                const hasContent = content.length > 0;
                const hasTools = toolParts.length > 0;

                if (!hasContent && !hasTools) return null;

                return (
                  <div key={message.id} className="space-y-3">
                    {/* Tool call indicators */}
                    {hasTools &&
                      toolParts.map((toolPart) => (
                        <ToolCallUI
                          key={`tool-${message.id}-${toolPart.toolCallId}`}
                          toolPart={toolPart}
                          closeChat={closeChat}
                        />
                      ))}

                    {/* Message content */}
                    {hasContent && (
                      <MessageBubble
                        role={message.role}
                        content={content}
                        closeChat={closeChat}
                      />
                    )}
                  </div>
                );
              })}

              {/* Loading indicator */}
              {isLoading && messages[messages.length - 1]?.role === "user" && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900/30">
                    <Bot className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl bg-zinc-100 px-4 py-2 dark:bg-zinc-800">
                    <div className="flex gap-1">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-orange-400 [animation-delay:-0.3s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-orange-400 [animation-delay:-0.15s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-orange-400" />
                    </div>
                  </div>
                </div>
              )}

              {/* Scroll anchor */}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mb-3 rounded-xl border border-orange-300 bg-orange-50 p-4 text-sm text-zinc-900 dark:border-orange-800 dark:bg-orange-950 dark:text-zinc-100"
          >
            <p>
              {failure?.message}{" "}
              <a href="/contact" className="underline">
                contact us
              </a>{" "}
              for help.
            </p>
            <button
              type="button"
              className="mt-2 min-h-11 font-semibold underline underline-offset-4"
              onClick={() => {
                clearError();
                if (failure?.code === "UNAUTHENTICATED") {
                  closeChat();
                  void openSignIn();
                } else if (failure?.code === "REQUEST_TOO_LARGE")
                  setMessages([]);
                else void regenerate();
              }}
            >
              {failure?.code === "UNAUTHENTICATED"
                ? "Sign in again"
                : failure?.code === "REQUEST_TOO_LARGE"
                  ? "Start a new conversation"
                  : "Try again"}
            </button>
          </div>
        )}
        {/* Input */}
        <div className="sf-chat-composer shrink-0 border-t border-zinc-200 px-4 py-4 dark:border-zinc-800">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about the collection..."
              aria-label="Message the shopping assistant"
              disabled={isLoading}
              className="min-w-0 flex-1 text-base"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={!input.trim() || isLoading}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
