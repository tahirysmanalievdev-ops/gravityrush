import { useKeyboardControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  CapsuleCollider,
  RigidBody,
  euler,
  quat,
  vec3,
} from "@react-three/rapier";
import { setState, myPlayer } from "playroomkit";
import { useRef, useState } from "react";
import { Vector3 } from "three";
import { Controls } from "../hooks/useControls";
import { useAudioManager } from "../hooks/useAudioManager";
import { useGameState } from "../hooks/useGameState";
import { Character } from "./Character";
import { FLOORS, FLOOR_HEIGHT } from "./GameArena";

const MOVEMENT_SPEED = 4.2;
const JUMP_FORCE = 8;
const ROTATION_SPEED = 2.5;
const vel = new Vector3();

export const CharacterController = ({
  player = false,
  firstNonDeadPlayer = false,
  controls,
  state,
  ...props
}) => {
  const { playAudio } = useAudioManager();
  const isDead = state.getState("dead");
  const [animation, setAnimation] = useState("idle");
  const { stage, isStreamScreen, players } = useGameState();
  const [, get] = useKeyboardControls();
  const rb = useRef();
  const inTheAir = useRef(true);
  const landed = useRef(false);
  const cameraPosition = useRef(null);
  const cameraLookAt = useRef(null);
  const hasInitialized = useRef(false);
  const [rotation, setRotation] = useState(0);
  const lastSyncTime = useRef(0);
  const lastAnimation = useRef("idle");
  const targetRotation = useRef(0);

  useFrame(({ camera }) => {
    if (!rb.current) return;

    // Force wake up regularly if in the air during gameplay to ensure gravity kicks in
    if (stage === "game" && player && inTheAir.current && rb.current) {
      if (!hasInitialized.current) {
        console.log("[CharController] 🚀 Local player physics active & waking up:", state.id);
        hasInitialized.current = true;
      }
      rb.current.wakeUp();
    }

    if (stage === "lobby") {
      return;
    }
    const isLocalPlayer = player && !isStreamScreen;
    const shouldTrack = isStreamScreen ? (firstNonDeadPlayer || players[0]?.state.id === state.id) : isLocalPlayer;

    if (shouldTrack && rb.current) {
      const rbPosition = vec3(rb.current.translation());
      if (!cameraLookAt.current) cameraLookAt.current = rbPosition.clone();
      cameraLookAt.current.lerp(rbPosition, 0.1);
      camera.lookAt(cameraLookAt.current);

      if (cameraPosition.current) {
        const worldPos = new Vector3();
        cameraPosition.current.getWorldPosition(worldPos);
        camera.position.lerp(worldPos, 0.1);
      }
    }

    if (stage !== "game") {
      return;
    }

    if (!player) {
      const pos = state.getState("pos");
      if (pos) {
        rb.current.setNextKinematicTranslation(pos);
      }
      const rot = state.getState("rot");
      if (rot) {
        rb.current.setNextKinematicRotation(rot);
      }
      const anim = state.getState("animation");
      if (anim && anim !== lastAnimation.current) {
        lastAnimation.current = anim;
        setAnimation(anim);
      }
      return;
    }

    const rotVel = { x: 0, y: 0, z: 0 };
    const curVel = rb.current.linvel();
    vel.set(0, 0, 0);

    const angle = controls?.angle?.() ?? 0;
    const joystickPressed = controls?.isJoystickPressed?.() ?? false;

    if (get()[Controls.forward]) {
      vel.z += MOVEMENT_SPEED;
    } else if (get()[Controls.back]) {
      vel.z -= MOVEMENT_SPEED;
    }

    if (get()[Controls.left]) {
      rotVel.y += ROTATION_SPEED;
    } else if (get()[Controls.right]) {
      rotVel.y -= ROTATION_SPEED;
    }

    // Joystick direct movement (Top-down style for mobile)
    if (joystickPressed) {
      // Fix Inversion: UP moves AWAY (-Z), RIGHT moves RIGHT (+X)
      vel.z = -Math.cos(angle) * MOVEMENT_SPEED;
      vel.x = -Math.sin(angle) * MOVEMENT_SPEED;
    }

    rb.current.setAngvel(rotVel);

    // Apply character's Y rotation to keyboard movement only
    const eulerRot = euler().setFromQuaternion(quat(rb.current.rotation()));
    if (!joystickPressed) {
      vel.applyEuler(eulerRot);
    }

    if ((get()[Controls.jump] || controls?.isPressed?.("Jump")) && !inTheAir.current) {
      vel.y = JUMP_FORCE;
      inTheAir.current = true;
      landed.current = false;
    } else {
      // IMPORTANT: Preserve gravity's velocity!
      vel.y = curVel.y;
    }

    rb.current.setLinvel(vel);

    const movement = Math.abs(vel.x) + Math.abs(vel.z);

    // ROTATION: Face direction of movement
    if (movement > 0.1) {
      targetRotation.current = Math.atan2(vel.x, vel.z);
    }
    // Smoothly lerp towards target rotation
    let angleDiff = targetRotation.current - rotation;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    setRotation((prev) => prev + angleDiff * 0.2);

    const now = Date.now();
    if (player && now - lastSyncTime.current > 40) {
      state.setState("pos", rb.current.translation());
      state.setState("rot", rotation); // Sync the rotation angle
      lastSyncTime.current = now;
    }

    // ANIMATION - only update if changed
    let newAnimation = "idle";
    if (inTheAir.current && vel.y > 2) {
      newAnimation = "jump_up";
    } else if (inTheAir.current && vel.y < -5) {
      newAnimation = "fall";
    } else if (movement > 1 || inTheAir.current) {
      newAnimation = "run";
    }

    if (newAnimation !== lastAnimation.current) {
      lastAnimation.current = newAnimation;
      setAnimation(newAnimation);
      state.setState("animation", newAnimation);
    }

    if (
      rb.current &&
      rb.current.translation().y < -FLOOR_HEIGHT * FLOORS.length &&
      !state.getState("dead")
    ) {
      state.setState("dead", true);
      state.setState("animation", "fall");
      setState("lastDead", state.getProfile(), true);
      playAudio("Dead", true);
    }
  });

  const startingPos = state.getState("startingPos");
  if (!startingPos) {
    return null;
  }

  return (
    <RigidBody
      {...props}
      type={player ? "dynamic" : "kinematicPosition"}
      position-x={startingPos.x}
      position-z={startingPos.z}
      colliders={false}
      canSleep={false}
      enabledRotations={[false, true, false]}
      ref={rb}
      onCollisionEnter={(e) => {
        if (e.other.rigidBodyObject && e.other.rigidBodyObject.name === "hexagon") {
          inTheAir.current = false;
          landed.current = true;
          if (!rb.current) {
            return;
          }
          const curVel = rb.current.linvel();
          curVel.y = 0;
          rb.current.setLinvel(curVel);
        }
      }}
      onCollisionExit={() => {
        inTheAir.current = true;
        landed.current = false;
      }}
      gravityScale={stage === "game" ? 2.5 : 0}
      name={player ? "player" : "other"}
    >
      <group ref={cameraPosition} position={[0, 8, -14]}></group>
      <Character
        scale={0.42}
        color={state.getProfile()?.color}
        name={state.getProfile()?.name}
        position-y={0.2}
        animation={animation}
        rotation-y={player ? rotation : state.getState("rot") || 0}
      />
      <CapsuleCollider args={[0.1, 0.38]} position={[0, 0.68, 0]} />
    </RigidBody>
  );
};
