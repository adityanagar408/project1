import React, { useRef, useEffect, useState } from "react";
import "./chat.css";
import EmojiPicker from "emoji-picker-react";
import { db } from "../../lib/firebase";
import { ref, onValue, get, update } from "firebase/database";
import { useChatStore } from "../../lib/chatStore";
import { useUserStore } from "../../lib/userStore";
import upload from "../../lib/upload";

const Chat = () => {
  const [chat, setChat] = useState({});
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [img, setImg] = useState({ file: null, url: "" });

  const endRef = useRef(null);
  const { currentUser } = useUserStore();
  const { chatId, user, isCurrentUserBlocked, isReceiverBlocked } = useChatStore();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat?.messages]);

  useEffect(() => {
    if (!chatId) return;
    const chatRef = ref(db, `chats/${chatId}`);
    const unSub = onValue(chatRef, (snapshot) => {
      setChat(snapshot.val() || { messages: [] });
    });
    return () => unSub();
  }, [chatId]);

  const handleSend = async () => {
    if (text === "" && !img.file) return;
    let imgUrl = null;
    try {
      if (img.file) imgUrl = await upload(img.file);

      const chatRef = ref(db, `chats/${chatId}`);
      const chatSnap = await get(chatRef);
      const currentMessages = chatSnap.val()?.messages || [];
      
      const newMessage = {
        senderId: currentUser.id,
        text,
        createdAt: Date.now(),
        ...(imgUrl && { img: imgUrl }),
      };

      await update(chatRef, { messages: [...currentMessages, newMessage] });

      const userIDs = [currentUser.id, user.id];
      userIDs.forEach(async (id) => {
        const userChatRef = ref(db, `userchats/${id}`);
        const snapshot = await get(userChatRef);
        if (snapshot.exists()) {
          const data = snapshot.val();
          const chatIndex = data.chats.findIndex((c) => c.chatId === chatId);
          data.chats[chatIndex].lastMessage = text || "Image sent";
          data.chats[chatIndex].updatedAt = Date.now();
          data.chats[chatIndex].isSeen = id === currentUser.id;
          await update(userChatRef, { chats: data.chats });
        }
      });

      setText("");
      setImg({ file: null, url: "" });
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <div className="chat">
      <div className="top">
        <div className="user">
          <img src={user?.avatar || "./avatar.png"} alt="" />
          <div className="texts">
            <span>{user?.username}</span>
            <p>Active Now</p>
          </div>
        </div>
      </div>
      <div className="center">
        {chat?.messages?.map((msg, index) => (
          <div key={index} className={msg.senderId === currentUser.id ? "message own" : "message"}>
            <div className="texts">
              {msg.img && <img src={msg.img} alt="" />}
              <p>{msg.text}</p>
            </div>
          </div>
        ))}
        <div ref={endRef}></div>
      </div>
      <div className="bottom">
        <input type="text" placeholder="Type a message..." value={text} onChange={(e) => setText(e.target.value)} disabled={isCurrentUserBlocked || isReceiverBlocked} />
        <button className="sendButton" onClick={handleSend} disabled={isCurrentUserBlocked || isReceiverBlocked}>Send</button>
      </div>
    </div>
  );
};

export default Chat;