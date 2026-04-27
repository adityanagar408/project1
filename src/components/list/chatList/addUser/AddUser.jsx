import React, { useState } from "react";
import "./addUser.css";
import { db } from "../../../../lib/firebase";
import { 
  ref, 
  query, 
  orderByChild, 
  equalTo, 
  get, 
  set, 
  push, 
  update 
} from "firebase/database"; // Realtime DB imports
import { useUserStore } from "../../../../lib/userStore";

const AddUser = ({ setAddMode }) => {
  const [user, setUser] = useState(null);
  const { currentUser } = useUserStore();

  const handleSearch = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const username = formData.get("username");

    try {
      // Realtime Database query to find user by username
      const userRef = ref(db, "users");
      const q = query(userRef, orderByChild("username"), equalTo(username));
      const querySnapShot = await get(q);

      if (querySnapShot.exists()) {
        // Realtime DB query results return an object where key is the UID
        const data = querySnapShot.val();
        const userId = Object.keys(data)[0];
        setUser({ ...data[userId], id: userId });
      } else {
        setUser(null);
        console.log("User not found");
      }
    } catch (err) {
      console.log("Error searching user:", err);
    }
  };

  const handleAdd = async () => {
    if (!user) return;

    try {
      // 1. Create a unique chat ID
      const chatListRef = ref(db, "chats");
      const newChatRef = push(chatListRef);
      const newChatId = newChatRef.key;

      // 2. Initialize the chat messages branch
      await set(newChatRef, {
        createdAt: Date.now(),
        messages: [],
      });

      // 3. Update userchats for the found user (Receiver)
      const receiverChatRef = ref(db, `userchats/${user.id}`);
      const receiverSnap = await get(receiverChatRef);
      const receiverData = receiverSnap.val() || { chats: [] };
      
      const updatedReceiverChats = receiverData.chats ? [...receiverData.chats] : [];
      updatedReceiverChats.push({
        chatId: newChatId,
        lastMessage: "",
        reciverId: currentUser.id,
        updatedAt: Date.now(),
      });

      await update(receiverChatRef, { chats: updatedReceiverChats });

      // 4. Update userchats for the Current User (Sender)
      const currentUserChatRef = ref(db, `userchats/${currentUser.id}`);
      const currentUserSnap = await get(currentUserChatRef);
      const currentUserData = currentUserSnap.val() || { chats: [] };

      const updatedCurrentUserChats = currentUserData.chats ? [...currentUserData.chats] : [];
      updatedCurrentUserChats.push({
        chatId: newChatId,
        lastMessage: "",
        reciverId: user.id,
        updatedAt: Date.now(),
      });

      await update(currentUserChatRef, { chats: updatedCurrentUserChats });

      setAddMode(false);
    } catch (error) {
      console.log("Error adding user:", error);
    }
  };

  return (
    <div className="addUser">
      <form onSubmit={handleSearch}>
        <input type="text" placeholder="Username" name="username" />
        <button>Search</button>
      </form>
      {user && (
        <div className="user">
          <div className="detail">
            <img src={user.avatar || "./avatar.png"} alt="avatar" />
            <span>{user.username}</span>
          </div>
          <button onClick={handleAdd}>Add User</button>
        </div>
      )}
    </div>
  );
};

export default AddUser;