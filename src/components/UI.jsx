import { isStreamScreen, getRoomCode } from "playroomkit";
import { useGameState } from "../hooks/useGameState";
import { useEffect as React_useEffect } from "react";

export const UI = () => {
  const {
    timer,
    stage,
    players,
    host,
    startGame,
    isStreamScreen: ctxIsStream,
  } = useGameState();

  const isStream = ctxIsStream;

  console.log("[UI Render]", { stage, isStream, roomCode: getRoomCode(), players: players.length });

  return (
    <main className="fixed z-[10] inset-0 pointer-events-none">
      {/* Gamepad Mode Overlay for Phones - Purely visual, handles no pointers */}
      {!isStream && players.length > 1 && (
        <div className="fixed inset-0 bg-transparent pointer-events-none flex flex-col items-center justify-center select-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-10 pointer-events-none">
            <svg width="300" height="300" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1">
              <rect x="2" y="6" width="20" height="12" rx="2"></rect>
              <line x1="6" y1="12" x2="10" y2="12"></line>
              <line x1="8" y1="10" x2="8" y2="14"></line>
            </svg>
          </div>
          <p className="text-white/40 font-black text-2xl uppercase tracking-widest mt-32">
            CONTROLLER MODE
          </p>
        </div>
      )}

      {/* Players List (Top Left) */}
      <div className="absolute top-4 left-4 flex flex-row gap-4">
        {players.map((p) => (
          <div key={p.state.id} className="flex flex-col items-center">
            <img
              className={`w-12 h-12 rounded-full ${p.state.getState("dead") ? "filter grayscale" : ""}`}
              src={p.state.getProfile()?.photo || "images/default-avatar.png"}
              alt="avatar"
            />
            <p className="text-white max-w-20 truncate text-[10px] font-bold mt-1 uppercase">
              {p.state.getProfile()?.name || "Player"}
            </p>
          </div>
        ))}
      </div>

      {/* Timer (Top Right) */}
      {timer >= 0 && stage !== "lobby" && (
        <h2 className="absolute right-4 top-4 text-5xl text-white font-black drop-shadow-lg">
          {timer}
        </h2>
      )}

      {/* Lobby Controls */}
      {stage === "lobby" && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 pointer-events-auto">
          {isStream && players.length > 0 && (
            <button
              className="bg-yellow-400 hover:bg-yellow-300 transform hover:scale-110 transition-all text-[#041c0b] px-12 py-4 rounded-xl font-black text-2xl shadow-[0_8px_0_rgb(161,98,7)] active:translate-y-1 active:shadow-none"
              onClick={startGame}
            >
              START GAME
            </button>
          )}
          {!isStream && stage === "lobby" && (
            <p className="text-white font-black text-sm uppercase tracking-widest animate-pulse opacity-50">
              Waiting for host to start...
            </p>
          )}
        </div>
      )}

      {/* Room Code (Stream View Only) */}
      {isStream && (stage === "lobby" || stage === "countdown") && (
        <div className="absolute top-1/2 left-8 -translate-y-1/2 flex flex-col items-center gap-2 pointer-events-none z-50">
          <p className="text-white/40 font-black tracking-[0.3em] text-sm italic uppercase rotate-90 origin-left translate-x-8">
            ROOM CODE
          </p>
          <div className="bg-white px-6 py-4 rounded-2xl shadow-2xl border-4 border-yellow-400">
            <p className="text-[#041c0b] font-black text-6xl tracking-widest leading-none">
              {getRoomCode() || "...."}
            </p>
          </div>
        </div>
      )}
    </main>
  );
};
