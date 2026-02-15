import {
  Joystick,
  isHost,
  isStreamScreen,
  myPlayer,
  onPlayerJoin,
  useMultiplayerState,
} from "playroomkit";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { randFloat } from "three/src/math/MathUtils.js";
import {
  HEX_X_SPACING,
  HEX_Z_SPACING,
  NB_COLUMNS,
  NB_ROWS,
} from "../components/GameArena";
import { NEXT_STAGE, TIMER_STAGE } from "./useGameConstants";

const GameStateContext = createContext();

export const GameStateProvider = ({ children }) => {
  const [winner, setWinner] = useMultiplayerState("winner", null);
  const [stage, setStage] = useMultiplayerState("gameStage", "lobby");
  const [timer, setTimer] = useMultiplayerState("timer", TIMER_STAGE.lobby);
  const [players, setPlayers] = useState([]);
  const [soloGame, setSoloGame] = useState(false);

  const host = isHost();
  const isInit = useRef(false);

  useEffect(() => {
    if (isInit.current) return;
    isInit.current = true;

    const cleanup = onPlayerJoin((state) => {
      const isStream = isStreamScreen();
      const me = myPlayer();

      console.log("[GameState] Player Join:", state.id, "Profile:", state.getProfile());

      // Don't create player for stream screen
      if (isStream && state.id === me?.id) return;

      setPlayers((prev) => {
        if (prev.some(p => p.state.id === state.id)) return prev;

        // Standard Joystick Creation
        const controls = new Joystick(state, {
          type: "angular",
          buttons: [{ id: "Jump", label: "Jump" }],
          zones: {
            left: { x: { start: 0, end: 0.5 }, y: { start: 0, end: 1 } },
            right: { x: { start: 0.5, end: 1 }, y: { start: 0, end: 1 } }
          }
        });

        const newPlayer = { state, controls };

        if (host) {
          state.setState("dead", false);
          state.setState("startingPos", {
            x: randFloat(-(NB_COLUMNS - 1) * HEX_X_SPACING / 2, (NB_COLUMNS - 1) * HEX_X_SPACING / 2),
            z: randFloat(-(NB_ROWS - 1) * HEX_Z_SPACING / 2, (NB_ROWS - 1) * HEX_Z_SPACING / 2),
          });
        }

        return [...prev, newPlayer];
      });

      state.onQuit(() => {
        setPlayers((prev) => prev.filter((p) => p.state.id !== state.id));
      });
    });

    return () => cleanup();
  }, [host]);

  // Timer & Stage Logic
  useEffect(() => {
    if (!host || stage === "lobby") return;

    console.log("[GameState] Timer logic active for host. Stage:", stage, "Timer:", timer);

    const interval = setInterval(() => {
      let newTime = stage === "game" ? timer + 1 : timer - 1;

      if (newTime === 0) {
        const nextStage = NEXT_STAGE[stage];
        console.log("[GameState] Stage Transition:", stage, "->", nextStage);
        if (nextStage === "lobby" || nextStage === "countdown") {
          players.forEach((p) => {
            p.state.setState("dead", false);
            p.state.setState("pos", null);
            p.state.setState("rot", null);
          });
        }
        setStage(nextStage, true);
        newTime = TIMER_STAGE[nextStage];
      } else {
        if (stage === "game") {
          const alive = players.filter((p) => !p.state.getState("dead"));
          const win = soloGame ? (alive.length === 0) : (alive.length === 1);
          if (win) {
            console.log("[GameState] Match Over! Stage: winner");
            setStage("winner", true);
            setWinner(alive[0]?.state.getProfile() || players[0]?.state.getProfile(), true);
            newTime = TIMER_STAGE.winner;
          }
        }
      }
      setTimer(newTime, true);
    }, 1000);

    return () => clearInterval(interval);
  }, [host, timer, stage, soloGame, players]);

  const startGame = () => {
    setStage("countdown", true);
    setTimer(TIMER_STAGE.countdown, true);
    setSoloGame(players.length === 1);
  };

  return (
    <GameStateContext.Provider value={{ stage, timer, players, host, isStreamScreen: isStreamScreen(), startGame }}>
      {children}
    </GameStateContext.Provider>
  );
};

export const useGameState = () => {
  const context = useContext(GameStateContext);
  if (!context) throw new Error("useGameState error");
  return context;
};
