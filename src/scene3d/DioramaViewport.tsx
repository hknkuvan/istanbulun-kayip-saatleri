import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import * as THREE from 'three';
import type { GameState, InteractableID } from '../engine/models';
import {
  buildDioramaForChapter,
  BuiltDiorama,
  createSceneRig,
  SceneRig,
} from './dioramaBuilder';

interface DioramaViewportProps {
  state: GameState;
  focusedInteractable: InteractableID | null;
  cameraResetToken: number;
  onTapInteractable: (id: InteractableID) => void;
  onCameraInteract: () => void;
}

const DEFAULT_THETA = 0.62;
const DEFAULT_PHI = 0.96;
const DEFAULT_RADIUS = 12.2;
const MIN_RADIUS = 7.4;
const MAX_RADIUS = 17.5;

export const DioramaViewport: React.FC<DioramaViewportProps> = ({
  state,
  focusedInteractable,
  cameraResetToken,
  onTapInteractable,
  onCameraInteract,
}) => {
  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  const onTapRef = useRef(onTapInteractable);
  onTapRef.current = onTapInteractable;

  const onCamRef = useRef(onCameraInteract);
  onCamRef.current = onCameraInteract;

  const sizeRef = useRef({ width: 390, height: 640 });
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rigRef = useRef<SceneRig | null>(null);
  const dioramaRef = useRef<BuiltDiorama | null>(null);
  const rafRef = useRef<number | null>(null);

  // Spherical orbit state (current & damped target)
  const orbitRef = useRef({
    theta: DEFAULT_THETA,
    targetTheta: DEFAULT_THETA,
    phi: DEFAULT_PHI,
    targetPhi: DEFAULT_PHI,
    radius: DEFAULT_RADIUS,
    targetRadius: DEFAULT_RADIUS,
    lookAt: new THREE.Vector3(0, 0.8, 0),
    targetLookAt: new THREE.Vector3(0, 0.8, 0),
  });

  // Reset camera smoothly when requested
  useEffect(() => {
    const o = orbitRef.current;
    o.targetTheta = DEFAULT_THETA;
    o.targetPhi = DEFAULT_PHI;
    o.targetRadius = DEFAULT_RADIUS;
    o.targetLookAt.set(0, 0.8, 0);
  }, [cameraResetToken]);

  // Smoothly focus camera toward focused interactable
  useEffect(() => {
    const diorama = dioramaRef.current;
    if (!focusedInteractable || !diorama) return;
    const pos = diorama.interactablePositions.get(focusedInteractable);
    if (pos) {
      orbitRef.current.targetLookAt.set(
        pos.x * 0.42,
        Math.max(0.6, pos.y * 0.55 + 0.35),
        pos.z * 0.42
      );
      orbitRef.current.targetRadius = Math.min(orbitRef.current.targetRadius, 10.6);
    }
  }, [focusedInteractable]);

  // Swap 3D diorama when chapter changes without recreating GL context
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    if (dioramaRef.current?.chapter === state.currentChapter) return;

    if (dioramaRef.current) {
      rig.scene.remove(dioramaRef.current.root);
      dioramaRef.current.dispose();
    }
    const next = buildDioramaForChapter(state.currentChapter);
    rig.scene.add(next.root);
    dioramaRef.current = next;

    // Reset framing for new chapter
    const o = orbitRef.current;
    o.targetTheta = DEFAULT_THETA;
    o.targetPhi = DEFAULT_PHI;
    o.targetRadius = DEFAULT_RADIUS;
    o.targetLookAt.set(0, 0.8, 0);
  }, [state.currentChapter]);

  // Cleanup animation loop on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      if (dioramaRef.current && rigRef.current) {
        rigRef.current.scene.remove(dioramaRef.current.root);
        dioramaRef.current.dispose();
        dioramaRef.current = null;
      }
    };
  }, []);

  const performRaycast = useCallback((locationX: number, locationY: number) => {
    const camera = cameraRef.current;
    const diorama = dioramaRef.current;
    const { width, height } = sizeRef.current;
    if (!camera || !diorama || width <= 0 || height <= 0) return;

    const ndc = new THREE.Vector2(
      (locationX / width) * 2 - 1,
      -(locationY / height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(diorama.root.children, true);

    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj) {
        if (obj.userData && typeof obj.userData.interactableId === 'string') {
          onTapRef.current(obj.userData.interactableId as InteractableID);
          return;
        }
        obj = obj.parent;
      }
    }
  }, []);

  // Touch gesture tracking: single-finger orbit, two-finger pinch zoom, tap raycast, double-tap reset
  const gestureRef = useRef({
    lastX: 0,
    lastY: 0,
    startX: 0,
    startY: 0,
    totalMove: 0,
    lastPinchDist: null as number | null,
    lastTapAt: 0,
  });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt: GestureResponderEvent) => {
          const { locationX, locationY, touches } = evt.nativeEvent;
          gestureRef.current.startX = locationX;
          gestureRef.current.startY = locationY;
          gestureRef.current.lastX = locationX;
          gestureRef.current.lastY = locationY;
          gestureRef.current.totalMove = 0;
          gestureRef.current.lastPinchDist =
            touches.length >= 2
              ? Math.hypot(
                  touches[0].pageX - touches[1].pageX,
                  touches[0].pageY - touches[1].pageY
                )
              : null;
        },
        onPanResponderMove: (evt: GestureResponderEvent) => {
          const { locationX, locationY, touches } = evt.nativeEvent;
          const o = orbitRef.current;

          if (touches.length >= 2) {
            const dist = Math.hypot(
              touches[0].pageX - touches[1].pageX,
              touches[0].pageY - touches[1].pageY
            );
            if (gestureRef.current.lastPinchDist !== null) {
              const delta = gestureRef.current.lastPinchDist - dist;
              o.targetRadius = THREE.MathUtils.clamp(
                o.targetRadius + delta * 0.024,
                MIN_RADIUS,
                MAX_RADIUS
              );
              onCamRef.current();
            }
            gestureRef.current.lastPinchDist = dist;
            gestureRef.current.totalMove += 20;
            return;
          }

          gestureRef.current.lastPinchDist = null;
          const dx = locationX - gestureRef.current.lastX;
          const dy = locationY - gestureRef.current.lastY;
          gestureRef.current.lastX = locationX;
          gestureRef.current.lastY = locationY;
          gestureRef.current.totalMove += Math.hypot(dx, dy);

          if (gestureRef.current.totalMove > 6) {
            o.targetTheta -= dx * 0.0085;
            o.targetPhi = THREE.MathUtils.clamp(
              o.targetPhi - dy * 0.0065,
              0.45,
              1.32
            );
            onCamRef.current();
          }
        },
        onPanResponderRelease: (evt: GestureResponderEvent) => {
          const g = gestureRef.current;
          g.lastPinchDist = null;
          if (g.totalMove < 10) {
            const now = Date.now();
            if (now - g.lastTapAt < 290) {
              // Double-tap resets framing smoothly
              const o = orbitRef.current;
              o.targetTheta = DEFAULT_THETA;
              o.targetPhi = DEFAULT_PHI;
              o.targetRadius = DEFAULT_RADIUS;
              o.targetLookAt.set(0, 0.8, 0);
              g.lastTapAt = 0;
              return;
            }
            g.lastTapAt = now;
            performRaycast(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
          }
        },
      }),
    [performRaycast]
  );

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    sizeRef.current = { width, height };
    if (cameraRef.current && height > 0) {
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
    }
  }, []);

  const handleContextCreate = useCallback((gl: ExpoWebGLRenderingContext) => {
    const width = gl.drawingBufferWidth || 390;
    const height = gl.drawingBufferHeight || 640;

    // Minimal canvas shim compatible with Three.js WebGLRenderer on expo-gl & web
    const canvasShim = {
      width,
      height,
      clientWidth: width,
      clientHeight: height,
      style: {},
      addEventListener: () => {},
      removeEventListener: () => {},
      getContext: () => gl,
    } as unknown as HTMLCanvasElement;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasShim,
      context: gl as unknown as WebGLRenderingContext,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    cameraRef.current = camera;

    const rig = createSceneRig();
    rigRef.current = rig;

    const diorama = buildDioramaForChapter(stateRef.current.currentChapter);
    rig.scene.add(diorama.root);
    dioramaRef.current = diorama;

    let lastTime = Date.now();
    const startTime = lastTime;

    const renderLoop = () => {
      rafRef.current = requestAnimationFrame(renderLoop);

      const now = Date.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      const currentState = stateRef.current;
      const isDawn = currentState.activeEnding === 'awaken_to_dawn';

      // Smoothly damp spherical orbit camera
      const o = orbitRef.current;
      const damp = 1 - Math.exp(-dt * 7.5);
      o.theta += (o.targetTheta - o.theta) * damp;
      o.phi += (o.targetPhi - o.phi) * damp;
      o.radius += (o.targetRadius - o.radius) * damp;
      o.lookAt.lerp(o.targetLookAt, damp);

      // Gentle ambient camera breathing
      const sway = Math.sin(elapsed * 0.35) * 0.015;
      const effTheta = o.theta + sway;

      camera.position.set(
        o.lookAt.x + o.radius * Math.sin(o.phi) * Math.sin(effTheta),
        o.lookAt.y + o.radius * Math.cos(o.phi),
        o.lookAt.z + o.radius * Math.sin(o.phi) * Math.cos(effTheta)
      );
      camera.lookAt(o.lookAt);

      // Update atmosphere & active diorama
      rig.updateAtmosphere(currentState.eraBlend, isDawn);
      dioramaRef.current?.update(elapsed, dt, currentState);

      renderer.render(rig.scene, camera);
      if (typeof (gl as unknown as { endFrameEXP?: () => void }).endFrameEXP === 'function') {
        (gl as unknown as { endFrameEXP: () => void }).endFrameEXP();
      }
    };

    renderLoop();
  }, []);

  return (
    <View
      style={styles.container}
      onLayout={handleLayout}
      {...panResponder.panHandlers}
    >
      <GLView style={styles.glView} onContextCreate={handleContextCreate} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07151F',
  },
  glView: {
    flex: 1,
  },
});
