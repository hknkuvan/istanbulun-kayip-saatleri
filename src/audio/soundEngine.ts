import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';
import type { AudioCue } from '../engine/models';

const SFX_ASSETS: Record<AudioCue, number> = {
  tap: require('../../assets/sfx/tap.wav'),
  chime: require('../../assets/sfx/chime.wav'),
  ticketSlide: require('../../assets/sfx/ticketSlide.wav'),
  unlock: require('../../assets/sfx/unlock.wav'),
  steam: require('../../assets/sfx/steam.wav'),
  foghorn: require('../../assets/sfx/foghorn.wav'),
  clockTick: require('../../assets/sfx/clockTick.wav'),
  ending: require('../../assets/sfx/ending.wav'),
};

let audioModeConfigured = false;
const playerCache = new Map<AudioCue, ReturnType<typeof createAudioPlayer>>();

async function ensureAudioMode() {
  if (audioModeConfigured || Platform.OS === 'web') return;
  audioModeConfigured = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
    });
  } catch {
    // Ignore audio session setup errors gracefully
  }
}

export function playAudioCue(cue: AudioCue): void {
  void (async () => {
    try {
      await ensureAudioMode();
      let player = playerCache.get(cue);
      if (!player) {
        player = createAudioPlayer(SFX_ASSETS[cue]);
        player.volume = 0.72;
        playerCache.set(cue, player);
      }
      await player.seekTo(0);
      player.play();
    } catch {
      // Never crash gameplay on audio hardware or simulator quirks
    }
  })();
}
