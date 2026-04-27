import { useState, useEffect } from "react";
import "./chatList.css";
import AddUser from "./addUser/AddUser";
import { useUserStore } from "../../../lib/userStore";
import { useChatStore } from "../../../lib/chatStore";
import { db } from "../../../lib/firebase";
import { ref, onValue, get, update } from "firebase/database";

const ChatList = () => {
  const [addMode, setAddMode] = useState(false);
  const [chats, setChats] = useState([]);
  const [inputSearch, setInputSearch] = useState("");

  const { currentUser } = useUserStore();
  const { changeChat } = useChatStore();

  useEffect(() => {
    if (!currentUser?.id) return;

    const chatRef = ref(db, `userchats/${currentUser.id}/chats`);

    const unSub = onValue(chatRef, async (snapshot) => {
      const items = snapshot.val() || [];

      const promises = items.map(async (item) => {
        const userRef = ref(db, `users/${item.reciverId}`);
        const userSnap = await get(userRef);
        const user = userSnap.val();
        return { ...item, user };
      });

      const chatData = await Promise.all(promises);
      setChats(chatData.sort((a, b) => b.updatedAt - a.updatedAt));
    });

    return () => unSub();
  }, [currentUser.id]);

  const handleSelect = async (chat) => {
    const userChats = chats.map((item) => {
      const { user, ...rest } = item;
      return rest;
    });

    const chatIndex = userChats.findIndex((item) => item.chatId === chat.chatId);

    if (chatIndex !== -1) {
      userChats[chatIndex].isSeen = true;
      const userChatRef = ref(db, `userchats/${currentUser.id}`);
      try {
        await update(userChatRef, { chats: userChats });
        changeChat(chat.chatId, chat.user);
      } catch (err) {
        console.log(err);
      }
    }
  };

  const filteredChats = chats.filter((c) =>
    c.user?.username?.toLowerCase().includes(inputSearch.toLowerCase())
  );

  return (
    <div className="chatList">
      <div className="search">
        <div className="searchBar">
          <img src="./search.png" alt="" />
          <input type="text" placeholder="Search..." onChange={(e) => setInputSearch(e.target.value)} />
        </div>
        <img src={addMode ? "./minus.png" : "./plus.png"} className="add" onClick={() => setAddMode(!addMode)} />
      </div>
      {filteredChats.map((chat) => (
        <div key={chat.chatId} className="item" onClick={() => handleSelect(chat)} style={{ backgroundColor: chat?.isSeen ? "transparent" : "#5183fe" }}>
          <img src={chat.user?.avatar || "./avatar.png"} alt="" />
          <div className="texts">
            <span>{chat.user?.username}</span>
            <p>{chat.lastMessage}</p>
          </div>
        </div>
      ))}
      {addMode && <AddUser setAddMode={setAddMode} />}
    </div>
  );
};

export default ChatList;