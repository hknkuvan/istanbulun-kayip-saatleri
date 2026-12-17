import React, { useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { GameTheme } from './theme';

interface TicketEraSliderProps {
  eraBlend: number;
  enabled: boolean;
  onChangeBlend: (blend: number) => void;
  onSnapEra: (era: 'present' | 'past') => void;
}

export const TicketEraSlider: React.FC<TicketEraSliderProps> = ({
  eraBlend,
  enabled,
  onChangeBlend,
  onSnapEra,
}) => {
  const [trackWidth, setTrackWidth] = useState(260);
  const trackWidthRef = useRef(260);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const onChangeRef = useRef(onChangeBlend);
  onChangeRef.current = onChangeBlend;

  const onSnapRef = useRef(onSnapEra);
  onSnapRef.current = onSnapEra;

  const blendRef = useRef(eraBlend);
  blendRef.current = eraBlend;

  const dragStartBlend = useRef(0);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.max(120, e.nativeEvent.layout.width - 44);
    trackWidthRef.current = w;
    setTrackWidth(w);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => enabledRef.current,
        onMoveShouldSetPanResponder: () => enabledRef.current,
        onPanResponderGrant: () => {
          dragStartBlend.current = blendRef.current;
        },
        onPanResponderMove: (_evt, gesture) => {
          if (!enabledRef.current) return;
          const next = Math.min(
            Math.max(
              dragStartBlend.current + gesture.dx / trackWidthRef.current,
              0
            ),
            1
          );
          onChangeRef.current(next);
        },
        onPanResponderRelease: () => {
          if (!enabledRef.current) return;
          const target = blendRef.current >= 0.5 ? 'past' : 'present';
          onSnapRef.current(target);
        },
      }),
    []
  );

  const isPast = eraBlend >= 0.5;
  const thumbLeft = Math.min(Math.max(eraBlend, 0), 1) * trackWidth;

  if (!enabled) {
    return (
      <View style={styles.lockedContainer}>
        <Ionicons
          name="ticket-outline"
          size={18}
          color={GameTheme.antiqueGold}
        />
        <Text style={styles.lockedText}>
          Zaman bileti henüz kilitli — Kadıköy Bilet Gişesi’ni incele
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.outerWrap}>
      <LinearGradient
        colors={
          isPast
            ? ['#F4E4BC', '#E5C687', '#D6AF66']
            : ['#D6E4E8', '#E9DFC8', '#DFCEAA']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.ticketBody}
      >
        {/* Vintage circular ticket punch cutouts */}
        <View style={[styles.notch, styles.notchLeft]} />
        <View style={[styles.notch, styles.notchRight]} />

        <View style={styles.headerRow}>
          <Pressable
            onPress={() => onSnapEra('present')}
            hitSlop={8}
            style={styles.eraTap}
          >
            <Text
              style={[
                styles.eraYear,
                !isPast && styles.eraYearActivePresent,
              ]}
            >
              00:00
            </Text>
            <Text style={styles.eraCaption}>ŞİMDİ</Text>
          </Pressable>

          <View style={styles.centerStamp}>
            <Text style={styles.stampTitle}>ŞEHİR HATLARI • SON SEFER</Text>
            <Text style={styles.stampSub}>
              {isPast ? '1987 YAZ AKŞAMI' : 'DONMUŞ GECE YARISI'}
            </Text>
          </View>

          <Pressable
            onPress={() => onSnapEra('past')}
            hitSlop={8}
            style={[styles.eraTap, styles.eraTapRight]}
          >
            <Text style={[styles.eraYear, isPast && styles.eraYearActivePast]}>
              1987
            </Text>
            <Text style={styles.eraCaption}>GEÇMİŞ</Text>
          </Pressable>
        </View>

        {/* Interactive slide rail */}
        <View
          style={styles.railArea}
          onLayout={handleLayout}
          {...panResponder.panHandlers}
        >
          <View style={styles.railTrack}>
            <View
              style={[
                styles.railFill,
                {
                  width: `${Math.round(eraBlend * 100)}%`,
                  backgroundColor: isPast ? '#B97824' : '#3C8AA3',
                },
              ]}
            />
          </View>

          <View style={[styles.thumb, { left: thumbLeft }]}>
            <Ionicons
              name={isPast ? 'sunny' : 'snow'}
              size={18}
              color={GameTheme.midnightDeep}
            />
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    width: '100%',
  },
  lockedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(13, 34, 46, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.35)',
  },
  lockedText: {
    color: GameTheme.mutedCream,
    fontSize: 13,
    fontWeight: '500',
  },
  ticketBody: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderWidth: 1.5,
    borderColor: '#A98340',
    position: 'relative',
    overflow: 'hidden',
  },
  notch: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: GameTheme.midnightDeep,
    top: '50%',
    marginTop: -9,
  },
  notchLeft: {
    left: -10,
  },
  notchRight: {
    right: -10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  eraTap: {
    alignItems: 'flex-start',
    minWidth: 56,
  },
  eraTapRight: {
    alignItems: 'flex-end',
  },
  eraYear: {
    fontSize: 16,
    fontWeight: '800',
    color: 'rgba(38, 28, 17, 0.55)',
    fontFamily: GameTheme.monoFont,
  },
  eraYearActivePresent: {
    color: '#124D63',
  },
  eraYearActivePast: {
    color: '#8C4E0D',
  },
  eraCaption: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: 'rgba(38, 28, 17, 0.65)',
  },
  centerStamp: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 6,
  },
  stampTitle: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: 'rgba(38, 28, 17, 0.72)',
  },
  stampSub: {
    fontSize: 11,
    fontWeight: '700',
    color: GameTheme.ticketInk,
    marginTop: 1,
  },
  railArea: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  railTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(38, 28, 17, 0.18)',
    overflow: 'hidden',
    marginHorizontal: 18,
  },
  railFill: {
    height: '100%',
    borderRadius: 4,
  },
  thumb: {
    position: 'absolute',
    width: 44,
    height: 32,
    borderRadius: 16,
    backgroundColor: GameTheme.brightGold,
    borderWidth: 2,
    borderColor: '#7A5416',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
