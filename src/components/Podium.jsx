import { Box } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { getState } from "playroomkit";
import { useEffect } from "react";
import { useAudioManager } from "../hooks/useAudioManager";
import { useGameState } from "../hooks/useGameState";
import { Character } from "./Character";

export const Podium = () => {
  const { players, winner } = useGameState();
  const playersAlive = players.filter((p) => !p.state.getState("dead"));
  const actualWinner = playersAlive[0]?.state.getProfile() || winner || getState("lastDead");
  const camera = useThree((state) => state.camera);
  const { playAudio } = useAudioManager();
  useEffect(() => {
    camera.position.set(5, 4, 12);
    camera.lookAt(0, 2, 0);
    playAudio("Kids Cheering", true);
    return () => {
      camera.position.set(0, 16, 10);
      camera.lookAt(0, 0, 0);
    };
  }, [playAudio]);
  return (
    <group>
      <Character
        name={actualWinner?.name}
        color={actualWinner?.color}
        position-y={0.5}
        animation="wave"
      />
      <Box scale-x={4} scale-z={2}>
        <meshStandardMaterial color="white" />
      </Box>
    </group>
  );
};
