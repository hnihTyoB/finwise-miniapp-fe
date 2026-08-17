import { create } from "zustand";
import { AIChatData } from "@/types/ai";

export interface AIChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  streamingText?: string;
  isStreaming?: boolean;
  data?: AIChatData;
  timestamp: string;
}

interface AIChatState {
  messages: AIChatMessage[];
  addMessages: (...messages: AIChatMessage[]) => void;
  updateMessage: (id: string, updates: Partial<AIChatMessage>) => void;
  clearMessages: () => void;
}

export const useAIChatStore = create<AIChatState>((set) => ({
  messages: [],
  addMessages: (...messages) => set((state) => ({
    messages: [...state.messages, ...messages],
  })),
  updateMessage: (id, updates) => set((state) => ({
    messages: state.messages.map((message) => (
      message.id === id ? { ...message, ...updates } : message
    )),
  })),
  clearMessages: () => set({ messages: [] }),
}));
