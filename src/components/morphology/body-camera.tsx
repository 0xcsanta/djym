import Ionicons from '@expo/vector-icons/Ionicons';
import { createElement, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { AlwaysDark } from '@/components/ui/always-dark';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { PagePadding, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWakeLock } from '@/hooks/use-wake-lock';
import { agree, combine, liveHint, type Landmark, type LiveHint, type PoseMeasure, type Tilt, type View as BodyView } from '@/lib/morpho-measure';
import { detectLive, measurePicture, measureSidePicture, openDetector, type Detector, type PoseResult } from '@/lib/pose';
import { middle, type Depths } from '@/lib/silhouette';
import { watchTilt } from '@/lib/tilt';
import { canSpeak, hush, say } from '@/lib/voice';

export type BodyCameraError = 'camera' | 'cameraDenied' | 'load';
type PhotoError = Exclude<Extract<PoseResult, { ok: false }>['error'], 'cancel'>;
export type Facing = 'user' | 'environment';
type Phase = 'starting' | 'guiding' | 'measuring';

const EVERY_MS = 120;
/** une consigne doit durer un peu avant de s'afficher, sinon elle clignote */
const SETTLE_MS = 500;
const REPEAT_MS = 7000;
/** entre deux prises : le temps de bouger et de se replacer */
const BREAK_MS = 5000;
/** prises de face puis de profil. Si celles de face ne s'accordent pas, on en refait, sans dépasser MAX_FRONT. */
const TAKES: Record<BodyView, number> = { front: 3, side: 2 };
const MAX_FRONT = 5;
/** assez de prises de face, et d'accord entre elles */
const frontDone = (takes: { measure: PoseMeasure }[]) =>
  takes.length >= MAX_FRONT || agree(takes.map((f) => f.measure), TAKES.front);
const COUNTDOWN = 3;
/** sous cette taille, l'image est trop petite pour mesurer */
const MIN_LONG_SIDE = 900;

const PHONE: (LiveHint | null)[] = ['level', 'roll', 'raise', 'lower'];
const PLACE: (LiveHint | null)[] = ['nobody', 'many', 'farther', 'closer', 'center'];

const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]] as const;
const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28] as const;

/** Ce que la caméra a mesuré : de face, de profil, ou les deux. */
export type BodyTakes = { front: { measure: PoseMeasure; picture: string } | null; depths: Depths | null };

type Props = {
  /** caméra arrière quand quelqu'un tient le téléphone, avant quand on est seul et qu'on doit voir l'écran */
  initialFacing: Facing;
  /** commence directement par le profil, quand la face est déjà faite */
  sideOnly?: boolean;
  onDone: (takes: BodyTakes) => void;
  onClose: () => void;
  onError: (e: BodyCameraError) => void;
};

/**
 * Caméra qui guide jusqu'aux bonnes photos : téléphone droit, bonne distance, bonne pose, puis déclenchement tout seul.
 * Trois prises de face, puis deux de profil (facultatives, pour les tours).
 * Chaque image est lue en mémoire puis remplacée par la suivante, rien n'est enregistré ni envoyé.
 */
export function BodyCamera(props: Props) {
  return (
    <AlwaysDark>
      <Camera {...props} />
    </AlwaysDark>
  );
}

function Camera({ initialFacing, sideOnly = false, onDone, onClose, onError }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const video = useRef<HTMLVideoElement | null>(null);
  const [facing, setFacing] = useState<Facing>(initialFacing);
  const [phase, setPhase] = useState<Phase>('starting');
  const [hint, setHint] = useState<LiveHint | null>('nobody');
  const [count, setCount] = useState<number | null>(null);
  const [tilt, setTilt] = useState<Tilt | null>(null);
  const [body, setBody] = useState<{ points: Landmark[]; width: number; height: number } | null>(null);
  const [failed, setFailed] = useState<PhotoError | null>(null);
  const [view, setView] = useState<BodyView>(sideOnly ? 'side' : 'front');
  const [taken, setTaken] = useState(0);
  /** consigne affichée entre deux prises */
  const [pause, setPause] = useState<'again' | 'differ' | 'side' | null>(null);
  // gardées si on change de caméra en route
  const fronts = useRef<{ measure: PoseMeasure; picture: string }[]>([]);
  const sides = useRef<Depths[]>([]);
  const [voice, setVoice] = useState(canSpeak);
  useWakeLock();

  const finish = () => {
    const taken = fronts.current;
    const front = taken.length ? combine(taken.map((f) => f.measure)) : null;
    onDone({
      front: front ? { measure: front.measure, picture: taken[front.best].picture } : null,
      depths: sides.current.length ? middle(sides.current) : null,
    });
  };
  const live = useRef({ finish, onError, voice, t, language: i18n.language });
  useEffect(() => {
    live.current = { finish, onError, voice, t, language: i18n.language };
  });
  const lastTilt = useRef<Tilt | null>(null);

  useEffect(() => {
    let shown = '';
    return watchTilt((next) => {
      lastTilt.current = next;
      const key = `${Math.round(next.pitch)}/${Math.round(next.roll)}`;
      if (key === shown) return;
      shown = key;
      setTilt(next);
    });
  }, []);

  useEffect(() => {
    let alive = true;
    let stream: MediaStream | null = null;
    let detector: Detector | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const canvas = document.createElement('canvas');
    const speak = (text: string) => {
      if (live.current.voice) say(text, live.current.language);
    };

    let current: LiveHint | null | undefined; // consigne affichée
    let next: LiveHint | null | undefined; // consigne candidate
    let nextSince = 0;
    let spokenAt = 0;
    let goodSince = 0;
    let lastCount: number | null = null;
    let pausedUntil = 0;
    let facingView: BodyView = sideOnly || frontDone(fronts.current) ? 'side' : 'front';

    const stopCount = () => {
      lastCount = null;
      goodSince = 0;
      setCount(null);
    };

    /** mesure l'image qui vient d'être jugée bonne */
    const take = async (d: Detector) => {
      stopCount();
      setPhase('measuring');
      const result = await (facingView === 'side' ? measureSidePicture(d, canvas) : measurePicture(d, canvas));
      if (!alive) return;
      if (!result.ok) {
        const error = result.error === 'cancel' ? 'image' : result.error;
        setFailed(error);
        speak(live.current.t(`morpho.errors.${error}`));
      } else {
        let next: 'again' | 'differ' | 'side' = 'again';
        if ('depths' in result) {
          sides.current.push(result.depths);
          if (sides.current.length >= TAKES.side) {
            alive = false;
            speak(live.current.t('morpho.live.done'));
            return live.current.finish();
          }
        } else {
          fronts.current.push(result);
          if (frontDone(fronts.current)) {
            facingView = 'side';
            setView('side');
            next = 'side';
          } else if (fronts.current.length >= TAKES.front) next = 'differ';
        }
        setTaken(facingView === 'side' ? sides.current.length : fronts.current.length);
        setPause(next);
        speak(live.current.t(`morpho.live.pause.${next}`));
      }
      setPhase('guiding');
      current = undefined;
      pausedUntil = Date.now() + BREAK_MS;
      timer = setTimeout(tick, EVERY_MS);
    };

    const tick = () => {
      const el = video.current;
      if (!alive || !detector) return;
      const ctx = canvas.getContext('2d');
      const now = Date.now();
      if (el && ctx && el.videoWidth > 0 && now >= pausedUntil) {
        if (pausedUntil) {
          pausedUntil = 0;
          setFailed(null);
          setPause(null);
        }
        canvas.width = el.videoWidth;
        canvas.height = el.videoHeight;
        ctx.drawImage(el, 0, 0);
        let people: Landmark[][] = [];
        try {
          people = detectLive(detector, canvas);
        } catch {
          // image illisible : on attend la suivante
        }
        setBody(people[0] ? { points: people[0], width: canvas.width, height: canvas.height } : null);
        const seen = liveHint(people, canvas, lastTilt.current, current === null, facingView);

        if (seen !== next) {
          next = seen;
          nextSince = now;
        }
        if (next !== current && (current === undefined || now - nextSince >= SETTLE_MS)) {
          current = next;
          setHint(current ?? null);
          spokenAt = now;
          if (current === null) goodSince = now;
          else stopCount();
          speak(live.current.t(current ? `morpho.live.hints.${current}` : 'morpho.live.hold'));
        } else if (current && now - spokenAt >= REPEAT_MS) {
          spokenAt = now;
          speak(live.current.t(`morpho.live.hints.${current}`));
        }

        // la première seconde sert à dire « ne bouge plus »
        if (current === null && goodSince) {
          const left = COUNTDOWN - Math.floor((now - goodSince - 1200) / 1000);
          if (left <= 0) {
            if (seen === null) return void take(detector);
          } else if (left <= COUNTDOWN && left !== lastCount) {
            lastCount = left;
            setCount(left);
            speak(String(left));
          }
        }
      }
      timer = setTimeout(tick, EVERY_MS);
    };

    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } },
        });
      } catch (e) {
        if (alive) live.current.onError((e as DOMException)?.name === 'NotAllowedError' ? 'cameraDenied' : 'camera');
        return;
      }
      const el = video.current;
      // écran fermé pendant la demande d'autorisation : on éteint la caméra tout de suite
      if (!alive || !el) return stream.getTracks().forEach((x) => x.stop());
      el.srcObject = stream;
      await el.play().catch(() => undefined);
      if (!alive) return;
      if (el.videoWidth && Math.max(el.videoWidth, el.videoHeight) < MIN_LONG_SIDE) return live.current.onError('camera');
      let opened: Detector;
      try {
        opened = await openDetector();
      } catch {
        if (alive) live.current.onError('load');
        return;
      }
      if (!alive) return opened.close();
      detector = opened;
      setPhase('guiding');
      tick();
    })();

    return () => {
      if (alive) hush(); // photo prise : on laisse finir la dernière phrase
      alive = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((x) => x.stop());
      detector?.close();
    };
  }, [facing, sideOnly]);

  const flip = () => {
    setPhase('starting');
    setBody(null);
    setHint('nobody');
    setCount(null);
    setFailed(null);
    setPause(null);
    setFacing(facing === 'user' ? 'environment' : 'user');
  };

  const good = phase === 'guiding' && hint === null && !failed && !pause;
  const color = good ? theme.primary : theme.ink;
  const message = failed
    ? t(`morpho.errors.${failed}`)
    : phase === 'starting'
      ? t('morpho.live.starting')
      : phase === 'measuring'
        ? t('morpho.analyzing')
        : pause
          ? t(`morpho.live.pause.${pause}`)
          : hint
            ? t(`morpho.live.hints.${hint}`)
            : t('morpho.live.hold');
  const detail =
    phase === 'starting'
      ? t('morpho.guide.download')
      : phase === 'guiding' && !failed && !pause && (hint === 'level' || hint === 'roll') && tilt
        ? t('morpho.live.degrees', { count: Math.round(hint === 'level' ? tilt.pitch : tilt.roll) })
        : null;

  const placed = !!body && !PLACE.includes(hint) && hint !== 'level' && hint !== 'roll';
  const steps = [
    // sans capteur, on ne peut rien dire du téléphone
    ...(tilt ? [{ key: 'phone', done: !PHONE.includes(hint) } as const] : []),
    { key: 'distance', done: placed } as const,
    { key: 'pose', done: good } as const,
  ];

  return (
    <Modal visible animationType="none" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.bg, paddingTop: insets.top + Spacing.two, paddingBottom: insets.bottom + Spacing.three }]}>
        <View style={styles.bar}>
          <IconButton icon="close" label={t('common.close')} onPress={onClose} />
          <View style={styles.right}>
            {canSpeak() ? (
              <IconButton
                icon={voice ? 'volume-high' : 'volume-mute'}
                label={t('morpho.live.voice')}
                pressed={voice}
                onPress={() => {
                  if (voice) hush();
                  setVoice(!voice);
                }}
              />
            ) : null}
            <IconButton icon="camera-reverse-outline" label={t('morpho.live.flip')} onPress={flip} disabled={phase !== 'guiding'} />
          </View>
        </View>

        <View style={[styles.frame, { backgroundColor: theme.surface, borderColor: good ? theme.primary : theme.line }]}>
          <View style={[StyleSheet.absoluteFill, facing === 'user' && styles.mirror]}>
            {createElement('video', {
              ref: video,
              muted: true,
              playsInline: true,
              autoPlay: true,
              'aria-hidden': true,
              style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' },
            })}
            {body && phase === 'guiding' && !pause ? <Skeleton {...body} color={color} /> : null}
          </View>
          {phase !== 'guiding' ? <ActivityIndicator size="large" color={theme.primary} /> : null}
          {count !== null ? (
            <Text style={[styles.count, { color: theme.primary }]} accessibilityLiveRegion="assertive">
              {count}
            </Text>
          ) : null}
        </View>

        <View style={styles.message}>
          <Text variant="label" tone="ink2" style={styles.center}>
            {t(`morpho.live.take.${view}`, { n: taken + 1, total: Math.max(TAKES[view], taken + 1) })}
          </Text>
          <Text variant="hero" style={[styles.center, styles.big, { color }]} accessibilityLiveRegion="polite">
            {message}
          </Text>
          {detail ? (
            <Text tone="ink2" style={styles.center}>
              {detail}
            </Text>
          ) : null}
        </View>

        <View style={styles.steps}>
          {steps.map((s) => (
            <View key={s.key} style={styles.step} accessible accessibilityLabel={`${t(`morpho.live.steps.${s.key}`)}, ${t(s.done ? 'morpho.live.ok' : 'morpho.live.todo')}`}>
              <Ionicons name={s.done ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={s.done ? theme.primary : theme.ink2} />
              <Text variant="label" tone={s.done ? 'ink' : 'ink2'}>
                {t(`morpho.live.steps.${s.key}`)}
              </Text>
            </View>
          ))}
        </View>
        {view === 'side' && !sideOnly ? <Button variant="ghost" label={t('morpho.live.skipSide')} onPress={finish} disabled={phase === 'measuring'} /> : null}
      </View>
    </Modal>
  );
}

/** Les articulations repérées, par-dessus l'image : on voit tout de suite si on est bien suivi. */
function Skeleton({ points, width, height, color }: { points: Landmark[]; width: number; height: number; color: string }) {
  const unit = Math.max(width, height) / 100;
  const seen = (i: number) => (points[i].visibility ?? 0) >= 0.5;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} pointerEvents="none">
      {BONES.filter(([a, b]) => seen(a) && seen(b)).map(([a, b]) => (
        <Line
          key={`${a}-${b}`}
          x1={points[a].x * width}
          y1={points[a].y * height}
          x2={points[b].x * width}
          y2={points[b].y * height}
          stroke={color}
          strokeWidth={unit * 0.6}
          strokeLinecap="round"
        />
      ))}
      {JOINTS.filter(seen).map((i) => (
        <Circle key={i} cx={points[i].x * width} cy={points[i].y * height} r={unit * 0.9} fill={color} />
      ))}
    </Svg>
  );
}

type IconButtonProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  pressed?: boolean;
  disabled?: boolean;
};

function IconButton({ icon, label, onPress, pressed, disabled }: IconButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-pressed={pressed}
      style={[styles.icon, { backgroundColor: theme.surface2, opacity: disabled ? 0.5 : 1 }]}>
      <Ionicons name={icon} size={22} color={theme.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: PagePadding, gap: Spacing.three },
  bar: { flexDirection: 'row', justifyContent: 'space-between' },
  right: { flexDirection: 'row', gap: Spacing.two },
  icon: { width: TouchTarget, height: TouchTarget, borderRadius: TouchTarget / 2, alignItems: 'center', justifyContent: 'center' },
  frame: { flex: 1, borderRadius: Radius.lg, borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  // caméra avant : on se voit comme dans un miroir, la photo mesurée reste à l'endroit
  mirror: { transform: [{ scaleX: -1 }] },
  count: { fontSize: 180, lineHeight: 200, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 24 },
  // hauteur fixe : l'image ne bouge pas quand la consigne change
  message: { minHeight: 142, justifyContent: 'center', gap: Spacing.one },
  big: { fontSize: 32, lineHeight: 37 },
  center: { textAlign: 'center' },
  steps: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.four, flexWrap: 'wrap' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
