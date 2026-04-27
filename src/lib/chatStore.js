import { create } from "zustand";
import { useUserStore } from "./userStore";
// db aur firestore imports hata diye kyunki is logic mein unki zaroorat nahi hai

export const useChatStore = create((set) => ({
  chatId: null,
  user: null,
  isCurrentUserBlocked: false,
  isReceiverBlocked: false, // Spelling fix: Bloacked -> Blocked

  changeChat: (chatId, user) => {
    const currentUser = useUserStore.getState().currentUser;

    // 1. Check if Current User is Blocked
    if (user?.blocked?.includes(currentUser.id)) {
      return set({
        chatId,
        user: null,
        isCurrentUserBlocked: true,
        isReceiverBlocked: false,
      });
    }

    // 2. Check if Receiver is Blocked
    else if (currentUser?.blocked?.includes(user?.id)) {
      return set({
        chatId,
        user: user,
        isCurrentUserBlocked: false,
        isReceiverBlocked: true,
      });
    } 
    
    // 3. Normal Chat State
    else {
      return set({
        chatId,
        user,
        isCurrentUserBlocked: false,
        isReceiverBlocked: false,
      });
    }
  },

  changeBlock: () => {
    set((state) => ({
      ...state,
      isReceiverBlocked: !state.isReceiverBlocked,
    }));
  },

  resetChat: () => {
    set({
      chatId: null,
      user: null,
      isCurrentUserBlocked: false,
      isReceiverBlocked: false,
    });
  },
}));