import React, { useState } from "react";
import "./login.css";
import { toast } from "react-hot-toast";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../../lib/firebase";
import { ref, set } from "firebase/database"; // Changed imports
import upload from "../../lib/upload";

const Login = () => {
  const [showRegister, setShowRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [avatar, setAvatar] = useState({ file: null, url: "" });

  const handleAvatar = (e) => {
    if (e.target.files[0]) {
      setAvatar({
        file: e.target.files[0],
        url: URL.createObjectURL(e.target.files[0]),
      });
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.target);
    const { username, email, password } = Object.fromEntries(formData);

    try {
      const res = await createUserWithEmailAndPassword(auth, email, password);
      
      let imgUrl = "";
      if (avatar.file) {
        imgUrl = await upload(avatar.file);
      }

      // Saving to Realtime Database instead of Firestore
      await set(ref(db, "users/" + res.user.uid), {
        username,
        email,
        avatar: imgUrl,
        id: res.user.uid,
        blocked: [],
      });

      await set(ref(db, "userchats/" + res.user.uid), {
        chats: [],
      });

      toast.success("Account created! You can login now!");
      setShowRegister(false);
    } catch (error) {
      console.error(error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.target);
    const { email, password } = Object.fromEntries(formData);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success("Welcome back!");
    } catch (error) {
      console.error(error);
      toast.error("Incorrect email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login">
      {/* ... (Your existing JSX code remains the same) ... */}
      {!showRegister ? (
        <div className="item">
          <h2>Welcome back,</h2>
          <form onSubmit={handleLogin}>
            <input type="email" placeholder="Email" name="email" required />
            <input type="password" placeholder="Password" name="password" required />
            <button disabled={loading}>{loading ? "Loading" : "Sign In"}</button>
          </form>
          <p>Don't have an account? <span onClick={() => setShowRegister(true)}>Register</span></p>
        </div>
      ) : (
        <div className="item">
          <h2>Create an Account</h2>
          <form onSubmit={handleRegister}>
            <label htmlFor="file">
              <img src={avatar.url || "./avatar.png"} alt="" />
              Upload an image
            </label>
            <input type="file" id="file" style={{ display: "none" }} onChange={handleAvatar} />
            <input type="text" placeholder="Username" name="username" required />
            <input type="email" placeholder="Email" name="email" required />
            <input type="password" placeholder="Password" name="password" required />
            <button disabled={loading}>{loading ? "Loading" : "Sign Up"}</button>
          </form>
          <p>Already have an account? <span onClick={() => setShowRegister(false)}>Login</span></p>
        </div>
      )}
    </div>
  );
};

export default Login;