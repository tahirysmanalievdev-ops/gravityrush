import { insertCoin, getRoomCode } from "playroomkit";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const root = createRoot(document.getElementById("root"));

const params = new URLSearchParams(window.location.search);
const roomCodeFromUrl = params.get("r");
const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

function Main() {
  const [initStage, setInitStage] = React.useState("landing");
  const [error, setError] = React.useState(null);

  const startPlayroom = (options = {}) => {
    console.log("[Playroom] Starting initialization...", options);
    setInitStage("loading");

    insertCoin({
      gameId: "Nrkxf84kYcXG6I3RY6sJ",
      skipLobby: false,
      ...options,
      roomCode: roomCodeFromUrl || undefined,
    }).then(() => {
      console.log("[Playroom] Initialized successfully!");
      setInitStage("game");
    }).catch((err) => {
      console.error("[Playroom] Initialization failed:", err);
      setError(err.message);
      setInitStage("landing");
    });
  };

  // Automatic join for Mobile or Links with room code
  React.useEffect(() => {
    if (roomCodeFromUrl || isMobile) {
      console.log("[Playroom] Automatic join triggered (Mobile/Link)");
      startPlayroom({ streamMode: false, spectator: false });
    }
  }, []);

  if (initStage === "game") {
    return (
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  }

  if (initStage === "loading") {
    return null;
  }

  return (
    <Landing
      onStart={() => startPlayroom({ streamMode: true, spectator: true })}
      error={error}
    />
  );
}

function Landing({ onStart, error }) {
  return (
    <div className="fixed inset-0 bg-[#041c0b] flex items-center justify-center z-[1000]">
      <div className="flex flex-col items-center gap-8">
        <h1 className="text-white text-7xl font-black italic tracking-tighter drop-shadow-2xl">
          GRAVITY RUSH
        </h1>
        <button
          onClick={onStart}
          className="bg-yellow-400 hover:bg-yellow-300 transform hover:scale-110 transition-all text-[#041c0b] px-16 py-6 rounded-2xl font-black text-4xl shadow-[0_12px_0_rgb(161,98,7)] active:translate-y-2 active:shadow-none"
        >
          HOST GAME
        </button>
        {error && (
          <p className="text-red-400 font-bold uppercase tracking-widest text-sm">
            Error: {error}
          </p>
        )}
        <p className="text-white/40 font-bold uppercase tracking-widest text-sm text-center">
          Click to generate room code<br />
          <span className="text-xs italic">Initial host MUST click this button</span>
        </p>
      </div>
    </div>
  );
}

root.render(<Main />);
