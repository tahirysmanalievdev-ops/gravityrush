import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Experience } from "./components/Experience";

import { KeyboardControls } from "@react-three/drei";
import { useMemo } from "react";
import { UI } from "./components/UI";
import { AudioManagerProvider } from "./hooks/useAudioManager";
import { GameStateProvider, useGameState } from "./hooks/useGameState";

import { Controls } from "./hooks/useControls";

function Game() {
  const { isStreamScreen } = useGameState();
  // We ALWAYS render the game logic (Physics) so that local players can sync their position
  // even if they don't see the full 3D world on their phone.

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 16, 10], fov: 42 }}
      style={{
        width: "100%",
        height: "100%"
      }}
      onPointerDown={(e) => {
        // Don't capture pointer events that start outside the canvas
        if (e.target !== e.currentTarget) {
          e.stopPropagation();
        }
      }}
    >
      <color attach="background" args={["#041c0b"]} />
      <Physics>
        <Experience />
      </Physics>
    </Canvas>
  );
}

function App() {
  const map = useMemo(
    () => [
      { name: Controls.forward, keys: ["ArrowUp", "KeyW"] },
      { name: Controls.back, keys: ["ArrowDown", "KeyS"] },
      { name: Controls.left, keys: ["ArrowLeft", "KeyA"] },
      { name: Controls.right, keys: ["ArrowRight", "KeyD"] },
      { name: Controls.jump, keys: ["Space"] },
    ],
    []
  );
  return (
    <KeyboardControls map={map}>
      <AudioManagerProvider>
        <GameStateProvider>
          <Game />
          <UI />
        </GameStateProvider>
      </AudioManagerProvider>
    </KeyboardControls>
  );
}

export default App;
