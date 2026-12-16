import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Fish,
  Mail,
  Maximize2,
  Minus,
  Moon,
  Pause,
  Plus,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ActiveBuffs,
  BaitId,
  CaughtFishRecord,
  FightingState,
  FishSpecies,
  FishingPhase,
  GameMode,
  HabitatId,
  LandAnimalDefinition,
  SavedProgress,
  TimeOfDay,
} from './game/types';
import {
  FISH_SPECIES,
  FISHERMAN_TIPS,
  getHabitatById,
  getLandAnimalById,
  getSpeciesByHabitat,
  getSpeciesById,
  HABITATS,
  ISLAND_IMAGE_PATH,
  TOTAL_DISCOVERABLE_COUNT,
} from './game/worldData';
import {
  BOTTLE_QUESTS,
  buyBaitPack,
  canUseBait,
  claimQuestReward,
  consumeBait,
  createDefaultProgress,
  evaluateQuestProgress,
  feedLandAnimal,
  getBaitById,
  getRecommendedBaitForHabitat,
  getRodByTier,
  upgradeRod,
} from './game/gameplay';
import {
  addDiscovery,
  beginFishingDuel,
  collectDriftBottle,
  createInitialSimulationState,
  findHabitatAtPoint,
  findNearestHabitatToPoint,
  greetFisherman,
  hitTestWorld,
  isWalkableLand,
  loadSavedProgress,
  MAX_ZOOM,
  MIN_ZOOM,
  panCameraByScreenDelta,
  recordCaughtFish,
  recordQuizSolved,
  resetCamera,
  saveProgress,
  screenToWorld,
  setCameraFocus,
  setFishingReelInput,
  spawnDriftBottle,
  spawnParticles,
  spawnRipple,
  stepSimulation,
  triggerAnimalReaction,
  triggerFishReaction,
  walkAndCastInHabitat,
  walkFishermanTo,
  walkFishermanToAnimal,
  worldToScreen,
  type ViewportRect,
} from './game/simulation';
import { renderIslandScene } from './game/canvasRenderer';
import { loadAllSprites, type SpriteMap } from './game/spriteStore';
import { soundEngine } from './game/soundEngine';
import { TitleOverlay } from './components/TitleOverlay';
import { HabitatCard } from './components/HabitatCard';
import { SpeciesDetailCard, type InspectedEntity } from './components/SpeciesDetailCard';
import { FieldGuideModal } from './components/FieldGuideModal';
import { PauseModal } from './components/PauseModal';
import { FishingDuelPanel } from './components/FishingDuelPanel';
import { BottleQuestModal } from './components/BottleQuestModal';
import {
  computePinchCameraUpdate,
  getHitTestScale,
  getOverviewFocusForViewport,
  isPinInsideSafeViewport,
  isTapMovement,
} from './game/touchGestures';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [gameMode, setGameMode] = useState<GameMode>(() =>
    shouldAutostart() ? 'playing' : 'title'
  );
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [muted, setMuted] = useState(false);
  const [activeHabitatId, setActiveHabitatId] = useState<HabitatId | null>(null);
  const [inspectedEntity, setInspectedEntity] = useState<InspectedEntity | null>(null);
  const [showFieldGuide, setShowFieldGuide] = useState(false);
  const [showBottleModal, setShowBottleModal] = useState(false);
  const [justPickedBottle, setJustPickedBottle] = useState(false);
  const [progress, setProgress] = useState<SavedProgress>(() => loadSavedProgress());
  const [selectedBait, setSelectedBait] = useState<BaitId>('herb');
  const [quizSelections, setQuizSelections] = useState<Partial<Record<HabitatId, number>>>({});
  const [fishermanUi, setFishermanUi] = useState<{
    phase: FishingPhase;
    habitatId: HabitatId;
    hookedIsKing: boolean;
  }>({ phase: 'idle', habitatId: 'ocean', hookedIsKing: false });
  const [fightingUi, setFightingUi] = useState<FightingState | null>(null);
  const [activeBuffsUi, setActiveBuffsUi] = useState<ActiveBuffs>({
    egretKingHabitat: null,
    deerCalmCharges: 0,
    frogSwiftCharges: 0,
  });
  const [feedNotice, setFeedNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isOverviewZoom, setIsOverviewZoom] = useState(true);
  const [pinPositions, setPinPositions] = useState<Record<HabitatId, { x: number; y: number }>>({
    lake: { x: 0, y: 0 },
    stream: { x: 0, y: 0 },
    estuary: { x: 0, y: 0 },
    coral: { x: 0, y: 0 },
    ocean: { x: 0, y: 0 },
  });

  // Canvas & simulation refs decoupled from React 60Hz re-renders
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef(createInitialSimulationState());
  const imageRef = useRef<HTMLImageElement | null>(null);
  const spritesRef = useRef<SpriteMap>({});
  const viewportRef = useRef<ViewportRect>({ width: 1280, height: 720 });
  const gameModeRef = useRef<GameMode>(gameMode);
  const timeOfDayRef = useRef<TimeOfDay>(timeOfDay);
  const progressRef = useRef<SavedProgress>(progress);
  const selectedBaitRef = useRef<BaitId>(selectedBait);
  const toastTimerRef = useRef<number | null>(null);
  const tipCounterRef = useRef(0);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    pointerType: string;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
  }>({ active: false, moved: false, pointerType: 'mouse', startX: 0, startY: 0, lastX: 0, lastY: 0 });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchedRef = useRef(false);
  const lastFishermanPhaseRef = useRef<FishingPhase>('idle');
  const lastFishermanHabitatRef = useRef<HabitatId>('ocean');
  const lastFightSyncRef = useRef(0);
  const lastOverviewRef = useRef(true);
  const lastPinSyncRef = useRef(0);
  const lastPinCamRef = useRef({ x: -1, y: -1, zoom: -1 });
  const onFightCaughtRef = useRef<(record: CaughtFishRecord, shellReward: number) => void>(() => {});
  const onFightSnappedRef = useRef<() => void>(() => {});
  const onArrivedAnimalRef = useRef<(animalId: string) => void>(() => {});
  const onArrivedCastRef = useRef<(habitatId: HabitatId) => void>(() => {});
  const keysPressedRef = useRef<Set<string>>(new Set());
  const habitatBtnRefs = useRef<Partial<Record<HabitatId, HTMLButtonElement | null>>>({});

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    gameModeRef.current = gameMode;
    document.body.dataset.state = gameMode;
  }, [gameMode]);

  useEffect(() => {
    timeOfDayRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    progressRef.current = progress;
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    selectedBaitRef.current = selectedBait;
  }, [selectedBait]);

  // Preload generated island diorama image & all 19 transparent PNG sprites once
  useEffect(() => {
    const img = new Image();
    img.src = ISLAND_IMAGE_PATH;
    img.onload = () => {
      imageRef.current = img;
    };
    spritesRef.current = loadAllSprites();
  }, []);

  const syncHabitatPins = useCallback(() => {
    const sim = simRef.current;
    const vp = viewportRef.current;
    lastPinCamRef.current = {
      x: sim.camera.centerX,
      y: sim.camera.centerY,
      zoom: sim.camera.zoom,
    };
    const next = {} as Record<HabitatId, { x: number; y: number }>;
    for (const h of HABITATS) {
      next[h.id] = worldToScreen(h.pinPos.x, h.pinPos.y, sim.camera, vp);
    }
    setPinPositions(next);
  }, []);

  const handleStartGame = useCallback(() => {
    const f = simRef.current.fisherman;
    const overview = getOverviewFocusForViewport(viewportRef.current, { x: f.x, y: f.y });
    setCameraFocus(
      simRef.current.camera,
      overview.centerX,
      overview.centerY,
      overview.zoom,
      viewportRef.current
    );
    setGameMode('playing');
    soundEngine.playUiChime(true);
  }, []);

  const handleFocusHabitat = useCallback((habitatId: HabitatId) => {
    const h = getHabitatById(habitatId);
    setCameraFocus(
      simRef.current.camera,
      h.focusCenter.x,
      h.focusCenter.y,
      h.focusZoom,
      viewportRef.current
    );
    // Auto-select this habitat's recommended bait if available in tackle box
    const rec = getRecommendedBaitForHabitat(habitatId);
    if (canUseBait(progressRef.current, rec)) {
      setSelectedBait(rec);
    } else {
      setSelectedBait('herb');
    }
    setInspectedEntity(null);
    setFeedNotice(null);
    setActiveHabitatId(habitatId);
    habitatBtnRefs.current[habitatId]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
    soundEngine.playUiChime(true);
  }, []);

  const handleResetView = useCallback(() => {
    const f = simRef.current.fisherman;
    if (viewportRef.current.width < viewportRef.current.height) {
      const overview = getOverviewFocusForViewport(viewportRef.current, { x: f.x, y: f.y });
      setCameraFocus(
        simRef.current.camera,
        overview.centerX,
        overview.centerY,
        overview.zoom,
        viewportRef.current
      );
    } else {
      resetCamera(simRef.current.camera, viewportRef.current);
    }
    setActiveHabitatId(null);
    setInspectedEntity(null);
    setFeedNotice(null);
  }, []);

  const handleZoomBy = useCallback((delta: number) => {
    const cam = simRef.current.camera;
    setCameraFocus(
      cam,
      cam.targetCenterX,
      cam.targetCenterY,
      cam.targetZoom + delta,
      viewportRef.current
    );
  }, []);

  const handleCastFishing = useCallback((habitatId: HabitatId) => {
    const h = getHabitatById(habitatId);
    const chosenBait: BaitId = canUseBait(progressRef.current, selectedBaitRef.current)
      ? selectedBaitRef.current
      : 'herb';
    if (chosenBait !== selectedBaitRef.current) {
      setSelectedBait(chosenBait);
    }
    setProgress((prev) => consumeBait(prev, chosenBait));
    const { startedImmediately } = walkAndCastInHabitat(
      simRef.current,
      habitatId,
      Math.random() * 10,
      chosenBait
    );
    setActiveBuffsUi({ ...simRef.current.buffs });
    setActiveHabitatId(null);
    setInspectedEntity(null);
    setFeedNotice(null);
    if (startedImmediately) {
      setFishermanUi({ phase: 'casting', habitatId, hookedIsKing: false });
      setCameraFocus(
        simRef.current.camera,
        (h.fishermanStandPos.x + h.fishermanCastTarget.x) / 2,
        (h.fishermanStandPos.y + h.fishermanCastTarget.y) / 2,
        Math.max(1.9, h.focusZoom - 0.15),
        viewportRef.current
      );
      soundEngine.playCastLine();
    } else {
      // Smoothly follow as he walks over to the shoreline to cast
      setCameraFocus(
        simRef.current.camera,
        (simRef.current.fisherman.x + h.fishermanStandPos.x) / 2,
        (simRef.current.fisherman.y + h.fishermanStandPos.y) / 2,
        Math.max(1.5, Math.min(simRef.current.camera.targetZoom, 1.85)),
        viewportRef.current
      );
      soundEngine.playUiChime(true);
    }
  }, []);

  const handleStartDuel = useCallback(() => {
    if (!beginFishingDuel(simRef.current)) return;
    soundEngine.playFishSplash();
    setActiveHabitatId(null);
    setInspectedEntity(null);
    setFeedNotice(null);
    setFishermanUi({
      phase: 'fighting',
      habitatId: simRef.current.fisherman.habitatId,
      hookedIsKing: simRef.current.fisherman.hookedIsKing,
    });
    if (simRef.current.fisherman.fighting) {
      setFightingUi({ ...simRef.current.fisherman.fighting });
    }
  }, []);

  useEffect(() => {
    onFightCaughtRef.current = (caught: CaughtFishRecord, shellReward: number) => {
      soundEngine.playCatchFanfare();
      const baitUsed = simRef.current.fisherman.selectedBait;
      setProgress((prev) => recordCaughtFish(prev, caught, shellReward, baitUsed));
      setActiveBuffsUi({ ...simRef.current.buffs });
      setFightingUi(null);
      setFishermanUi({
        phase: 'reeling',
        habitatId: simRef.current.fisherman.habitatId,
        hookedIsKing: Boolean(caught.isKing),
      });
      if (caught.isKing) {
        showToast(`钓获传说鱼王「${caught.name}」(${caught.lengthCm}cm) · +${shellReward} 贝壳币！`);
      }
      const sp = getSpeciesById(caught.speciesId);
      if (sp) {
        setActiveHabitatId(null);
        setFeedNotice(null);
        setInspectedEntity({
          kind: 'fish',
          species: sp,
          caughtLengthCm: caught.lengthCm,
          caughtIsKing: caught.isKing,
          caughtKingName: caught.name,
          caughtShellReward: shellReward,
        });
      }
    };
    onFightSnappedRef.current = () => {
      soundEngine.playLineSnap();
      setFightingUi(null);
      setFishermanUi({
        phase: 'idle',
        habitatId: simRef.current.fisherman.habitatId,
        hookedIsKing: false,
      });
      showToast('鱼线张力过高脱钩了，鱼儿冲刺时松手半秒即可轻松拉回！');
    };
    onArrivedAnimalRef.current = (animalId: string) => {
      const def = getLandAnimalById(animalId);
      if (!def) return;
      const sim = simRef.current;
      triggerAnimalReaction(sim, def.id);
      soundEngine.playAnimalVoice(def.kind);
      setProgress((prev) => addDiscovery(prev, def.id));
      setActiveHabitatId(null);
      setFeedNotice(null);
      setInspectedEntity({ kind: 'animal', animal: def });
      setCameraFocus(
        sim.camera,
        (def.homePos.x + sim.fisherman.x) / 2,
        (def.homePos.y + sim.fisherman.y) / 2,
        Math.max(2.1, sim.camera.targetZoom),
        viewportRef.current
      );
    };
    onArrivedCastRef.current = (habitatId: HabitatId) => {
      const h = getHabitatById(habitatId);
      setActiveBuffsUi({ ...simRef.current.buffs });
      setFishermanUi({ phase: 'casting', habitatId, hookedIsKing: false });
      setCameraFocus(
        simRef.current.camera,
        (h.fishermanStandPos.x + h.fishermanCastTarget.x) / 2,
        (h.fishermanStandPos.y + h.fishermanCastTarget.y) / 2,
        Math.max(1.9, h.focusZoom - 0.15),
        viewportRef.current
      );
      soundEngine.playCastLine();
    };
  }, [showToast]);

  const handleFeedAnimal = useCallback(
    (animalId: string) => {
      const targetHabitat: HabitatId = activeHabitatId ?? simRef.current.fisherman.habitatId;
      const outcome = feedLandAnimal(
        progressRef.current,
        simRef.current.buffs,
        animalId,
        targetHabitat,
        Math.random()
      );
      if (!outcome.ok) {
        soundEngine.playUiChime(false);
        setFeedNotice({ ok: false, text: outcome.reason ?? '暂时无法投喂' });
        return;
      }

      setProgress(outcome.nextProgress);
      simRef.current.buffs = outcome.nextBuffs;
      setActiveBuffsUi({ ...outcome.nextBuffs });

      const animal = triggerAnimalReaction(simRef.current, animalId);
      if (animal) {
        animal.speechText = outcome.speechText;
        animal.speechTimer = 3.2;
        spawnParticles(simRef.current, animal.x, animal.y - 0.022, 'heart', 6, '#ef5f67');
      }

      if (outcome.spawnBottle) {
        spawnDriftBottle(simRef.current);
      }

      const def = getLandAnimalById(animalId);
      if (def) {
        soundEngine.playAnimalVoice(def.kind);
      }
      soundEngine.playFeedSuccess();
      setFeedNotice({ ok: true, text: outcome.rewardSummary });
      showToast(outcome.rewardSummary);
    },
    [activeHabitatId, showToast]
  );

  const handleCollectBottle = useCallback(() => {
    if (!collectDriftBottle(simRef.current)) return;
    soundEngine.playBottlePop();
    setProgress((prev) => ({
      ...prev,
      shells: prev.shells + 8,
      bottlesOpened: prev.bottlesOpened + 1,
    }));
    setJustPickedBottle(true);
    setShowBottleModal(true);
  }, []);

  const handleClaimQuest = useCallback(
    (questId: string) => {
      const res = claimQuestReward(progressRef.current, questId);
      if (!res.ok) return;
      soundEngine.playCatchFanfare();
      setProgress(res.nextProgress);
      const q = BOTTLE_QUESTS.find((it) => it.id === questId);
      if (q) {
        showToast(`领取《${q.title}》委托谢礼：+${q.reward.shells} 贝壳币！`);
      }
    },
    [showToast]
  );

  const handleBuyBait = useCallback(
    (baitId: BaitId) => {
      const res = buyBaitPack(progressRef.current, baitId);
      if (!res.ok) {
        soundEngine.playUiChime(false);
        return;
      }
      soundEngine.playUiChime(true);
      setProgress(res.nextProgress);
      const def = getBaitById(baitId);
      showToast(`已购入 ${def.name} ×${def.packSize}`);
    },
    [showToast]
  );

  const handleUpgradeRod = useCallback(() => {
    const res = upgradeRod(progressRef.current);
    if (!res.ok) {
      soundEngine.playUiChime(false);
      return;
    }
    soundEngine.playCatchFanfare();
    setProgress(res.nextProgress);
    showToast(`钓竿升级成功：装备「${getRodByTier(res.newTier).name}」！`);
  }, [showToast]);

  const handleSelectQuizOption = useCallback((habitatId: HabitatId, optionIndex: 0 | 1) => {
    const habitat = getHabitatById(habitatId);
    setQuizSelections((prev) => ({ ...prev, [habitatId]: optionIndex }));
    if (optionIndex === habitat.quiz.correctIndex) {
      soundEngine.playUiChime(true);
      setProgress((prev) => {
        const already = prev.solvedQuizzes.includes(habitatId);
        const next = recordQuizSolved(prev, habitatId);
        return already ? next : { ...next, shells: next.shells + 15 };
      });
    } else {
      soundEngine.playUiChime(false);
    }
  }, []);

  const handleFocusFishSpecies = useCallback((species: FishSpecies) => {
    const fish = simRef.current.fishes.find((f) => f.speciesId === species.id);
    if (fish) {
      triggerFishReaction(simRef.current, fish.instanceId);
      setCameraFocus(simRef.current.camera, fish.x, fish.y, 2.25, viewportRef.current);
    } else {
      const h = getHabitatById(species.habitatId);
      setCameraFocus(
        simRef.current.camera,
        h.focusCenter.x,
        h.focusCenter.y,
        h.focusZoom,
        viewportRef.current
      );
    }
    soundEngine.playFishSplash();
    setProgress((prev) => addDiscovery(prev, species.id));
    setActiveHabitatId(null);
    setFeedNotice(null);
    setInspectedEntity({ kind: 'fish', species });
  }, []);

  const interactWithLandAnimal = useCallback((animal: LandAnimalDefinition, zoomIn = false) => {
    const sim = simRef.current;
    const { arrivedImmediately, standPos } = walkFishermanToAnimal(sim, animal.id);
    setActiveHabitatId(null);
    setFeedNotice(null);

    if (arrivedImmediately) {
      triggerAnimalReaction(sim, animal.id);
      soundEngine.playAnimalVoice(animal.kind);
      setProgress((prev) => addDiscovery(prev, animal.id));
      setInspectedEntity({ kind: 'animal', animal });
      if (zoomIn || sim.camera.zoom > 1.3) {
        setCameraFocus(
          sim.camera,
          (animal.homePos.x + standPos.x) / 2,
          (animal.homePos.y + standPos.y) / 2,
          Math.max(2.15, sim.camera.targetZoom),
          viewportRef.current
        );
      }
    } else {
      // Character walks smoothly over to stand beside the animal before greeting!
      setInspectedEntity(null);
      if (zoomIn) {
        setCameraFocus(
          sim.camera,
          (sim.fisherman.x + animal.homePos.x) / 2,
          (sim.fisherman.y + animal.homePos.y) / 2,
          1.75,
          viewportRef.current
        );
      }
    }
  }, []);

  const handleFocusLandAnimal = useCallback(
    (animal: LandAnimalDefinition) => {
      interactWithLandAnimal(animal, true);
    },
    [interactWithLandAnimal]
  );

  // Main 60fps Canvas Loop (mounted once, zero React churn per frame)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewportRef.current = { width: Math.max(1, rect.width), height: Math.max(1, rect.height) };
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      syncHabitatPins();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;

      const mode = gameModeRef.current;
      const sim = simRef.current;

      if (mode !== 'paused') {
        const keys = keysPressedRef.current;
        const moveInput = {
          x:
            (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
          y:
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0),
        };
        const events = stepSimulation(
          sim,
          rawDt,
          viewportRef.current,
          mode === 'title',
          progressRef.current.rodTier,
          moveInput
        );
        if (events.castLanded) {
          soundEngine.playWaterRipple();
        }
        if (events.biteTriggered) {
          if (events.kingBite) {
            soundEngine.playKingBiteBell();
          } else {
            soundEngine.playBiteBell();
          }
        }
        if (events.caughtRecord) {
          onFightCaughtRef.current(events.caughtRecord, events.caughtShellReward);
        }
        if (events.lineSnapped) {
          onFightSnappedRef.current();
        }
        if (events.arrivedAnimalId) {
          onArrivedAnimalRef.current(events.arrivedAnimalId);
        }
        if (events.arrivedCastHabitatId) {
          onArrivedCastRef.current(events.arrivedCastHabitatId);
        }
      }

      // Sync discrete fisherman phase or nearest-habitat transitions to React HUD
      if (
        sim.fisherman.phase !== lastFishermanPhaseRef.current ||
        sim.fisherman.habitatId !== lastFishermanHabitatRef.current
      ) {
        lastFishermanPhaseRef.current = sim.fisherman.phase;
        lastFishermanHabitatRef.current = sim.fisherman.habitatId;
        setFishermanUi({
          phase: sim.fisherman.phase,
          habitatId: sim.fisherman.habitatId,
          hookedIsKing: sim.fisherman.hookedIsKing,
        });
        if (sim.fisherman.phase !== 'fighting') {
          setFightingUi(null);
        }
      }

      // Throttled ~20Hz HUD sync ONLY while actively fighting a hooked fish
      if (sim.fisherman.phase === 'fighting' && sim.fisherman.fighting && ts - lastFightSyncRef.current > 48) {
        lastFightSyncRef.current = ts;
        setFightingUi({ ...sim.fisherman.fighting });
      }

      // Sync overview pin visibility & positions only when camera actually moves
      const overviewNow = sim.camera.zoom < 1.38;
      if (overviewNow !== lastOverviewRef.current) {
        lastOverviewRef.current = overviewNow;
        setIsOverviewZoom(overviewNow);
      }
      const camMoved =
        Math.abs(sim.camera.centerX - lastPinCamRef.current.x) > 1e-4 ||
        Math.abs(sim.camera.centerY - lastPinCamRef.current.y) > 1e-4 ||
        Math.abs(sim.camera.zoom - lastPinCamRef.current.zoom) > 1e-4;
      if (overviewNow && camMoved && ts - lastPinSyncRef.current > 60) {
        lastPinSyncRef.current = ts;
        syncHabitatPins();
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderIslandScene(ctx, sim, {
        viewport: viewportRef.current,
        dpr,
        islandImage: imageRef.current,
        sprites: spritesRef.current,
        timeOfDay: timeOfDayRef.current,
      });

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [syncHabitatPins]);

  // Global keyboard shortcuts (WASD/Arrows roam, Enter/Space Title & Reel, P/Esc Pause, M Mute)
  useEffect(() => {
    const moveCodes = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
    ]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (gameModeRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStartGame();
        return;
      }
      if (
        gameModeRef.current === 'playing' &&
        !showBottleModal &&
        !showFieldGuide &&
        moveCodes.has(e.code)
      ) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        keysPressedRef.current.add(e.code);
        if (activeHabitatId) setActiveHabitatId(null);
        if (inspectedEntity) {
          setInspectedEntity(null);
          setFeedNotice(null);
        }
        return;
      }
      if (gameModeRef.current === 'playing' && e.key === ' ') {
        if (simRef.current.fisherman.phase === 'biting') {
          e.preventDefault();
          handleStartDuel();
          return;
        }
        if (simRef.current.fisherman.phase === 'fighting') {
          e.preventDefault();
          setFishingReelInput(simRef.current, true);
          return;
        }
      }
      if (e.key === 'Escape') {
        if (showBottleModal) {
          setShowBottleModal(false);
        } else if (showFieldGuide) {
          setShowFieldGuide(false);
        } else if (activeHabitatId || inspectedEntity) {
          handleResetView();
        } else if (gameModeRef.current === 'playing') {
          setGameMode('paused');
        } else if (gameModeRef.current === 'paused') {
          setGameMode('playing');
        }
      } else if ((e.key === 'p' || e.key === 'P') && gameModeRef.current !== 'title') {
        setGameMode((prev) => (prev === 'paused' ? 'playing' : 'paused'));
      } else if (e.key === 'm' || e.key === 'M') {
        const nextMuted = soundEngine.toggleMute();
        setMuted(nextMuted);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.code);
      if (e.key === ' ' && simRef.current.fisherman.phase === 'fighting') {
        setFishingReelInput(simRef.current, false);
      }
    };

    const onBlur = () => {
      dragRef.current.active = false;
      activePointersRef.current.clear();
      pinchedRef.current = false;
      keysPressedRef.current.clear();
      setFishingReelInput(simRef.current, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    activeHabitatId,
    handleResetView,
    handleStartDuel,
    handleStartGame,
    inspectedEntity,
    showBottleModal,
    showFieldGuide,
  ]);

  // Pointer, Multi-Touch Pinch & Wheel Handlers on the interactive Canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameMode !== 'playing') return;
    e.currentTarget.setPointerCapture(e.pointerId);

    const rect = e.currentTarget.getBoundingClientRect();
    const localPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    activePointersRef.current.set(e.pointerId, localPos);

    // Direct tactile canvas hold-to-reel during an active fishing duel
    if (simRef.current.fisherman.phase === 'fighting') {
      setFishingReelInput(simRef.current, true);
      return;
    }

    if (activePointersRef.current.size >= 2) {
      // Transition cleanly into two-finger pinch-to-zoom mode
      pinchedRef.current = true;
      dragRef.current.active = false;
      dragRef.current.moved = true;
      return;
    }

    pinchedRef.current = false;
    dragRef.current = {
      active: true,
      moved: false,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // Two-finger pinch-to-zoom + midpoint pan on touchscreens
    if (gameMode === 'playing' && activePointersRef.current.has(e.pointerId)) {
      if (activePointersRef.current.size >= 2 && simRef.current.fisherman.phase !== 'fighting') {
        const entries = Array.from(activePointersRef.current.entries());
        const [id1, p1Prev] = entries[0];
        const [id2, p2Prev] = entries[1];
        const nextLocal = { x: sx, y: sy };
        activePointersRef.current.set(e.pointerId, nextLocal);

        if (e.pointerId === id1 || e.pointerId === id2) {
          const p1Next = e.pointerId === id1 ? nextLocal : p1Prev;
          const p2Next = e.pointerId === id2 ? nextLocal : p2Prev;
          const cam = simRef.current.camera;
          const updated = computePinchCameraUpdate(
            cam,
            p1Prev,
            p2Prev,
            p1Next,
            p2Next,
            viewportRef.current
          );
          cam.centerX = updated.centerX;
          cam.centerY = updated.centerY;
          cam.targetCenterX = updated.centerX;
          cam.targetCenterY = updated.centerY;
          cam.zoom = updated.zoom;
          cam.targetZoom = updated.zoom;
          syncHabitatPins();
        }
        return;
      }
      activePointersRef.current.set(e.pointerId, { x: sx, y: sy });
    }

    if (dragRef.current.active && gameMode === 'playing') {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      if (
        !isTapMovement(
          e.clientX - dragRef.current.startX,
          e.clientY - dragRef.current.startY,
          dragRef.current.pointerType
        )
      ) {
        dragRef.current.moved = true;
      }
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      if (dragRef.current.moved) {
        panCameraByScreenDelta(simRef.current.camera, dx, dy, viewportRef.current);
        syncHabitatPins();
      }
      return;
    }

    if (gameMode === 'playing' && e.pointerType === 'mouse') {
      const worldPt = screenToWorld(sx, sy, simRef.current.camera, viewportRef.current);
      const hit = hitTestWorld(simRef.current, worldPt);
      simRef.current.hoveredEntity = hit;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    const wasPinched = pinchedRef.current;
    activePointersRef.current.delete(e.pointerId);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (simRef.current.fisherman.phase === 'fighting') {
      if (activePointersRef.current.size === 0) {
        setFishingReelInput(simRef.current, false);
      }
      return;
    }

    // If one finger remains down after pinching, seamlessly resume panning without triggering a tap
    if (activePointersRef.current.size === 1) {
      const rect = e.currentTarget.getBoundingClientRect();
      const remaining = Array.from(activePointersRef.current.values())[0];
      dragRef.current = {
        active: true,
        moved: true,
        pointerType: e.pointerType,
        startX: rect.left + remaining.x,
        startY: rect.top + remaining.y,
        lastX: rect.left + remaining.x,
        lastY: rect.top + remaining.y,
      };
      return;
    }

    dragRef.current.active = false;
    dragRef.current.moved = false;
    pinchedRef.current = false;

    if (gameMode !== 'playing' || wasMoved || wasPinched) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const sim = simRef.current;
    const worldPt = screenToWorld(sx, sy, sim.camera, viewportRef.current);
    const hitScale = getHitTestScale(e.pointerType);

    // 1. If fish is actively biting, tapping near bobber or fisherman launches the reeling duel!
    if (sim.fisherman.phase === 'biting') {
      const bobDist = Math.hypot(worldPt.x - sim.fisherman.bobberX, worldPt.y - sim.fisherman.bobberY);
      const fDist = Math.hypot(worldPt.x - sim.fisherman.x, worldPt.y - sim.fisherman.y);
      const biteRadius = 0.085 * hitScale;
      if (bobDist < biteRadius || fDist < biteRadius) {
        handleStartDuel();
        return;
      }
    }

    // 2. Check interactive entities (drift bottle, fisherman, land animals, swimming fish)
    const hit = hitTestWorld(sim, worldPt, hitScale);
    if (hit) {
      if (hit.type === 'bottle') {
        handleCollectBottle();
        return;
      }

      if (hit.type === 'fisherman') {
        const tip = greetFisherman(sim, tipCounterRef.current++);
        const nearbyHabitatId =
          sim.fisherman.phase === 'idle' && sim.fisherman.pendingAction?.type !== 'fish'
            ? findNearestHabitatToPoint({ x: sim.fisherman.x, y: sim.fisherman.y })
            : sim.fisherman.habitatId;
        soundEngine.playUiChime(true);
        setActiveHabitatId(null);
        setFeedNotice(null);
        setInspectedEntity({
          kind: 'fisherman',
          habitatId: nearbyHabitatId,
          tip,
        });
        return;
      }

      if (hit.type === 'animal') {
        const def = getLandAnimalById(hit.id);
        if (def) {
          interactWithLandAnimal(def, false);
        }
        return;
      }

      if (hit.type === 'fish') {
        const fishInst = triggerFishReaction(sim, hit.id);
        if (fishInst) {
          const sp = getSpeciesById(fishInst.speciesId);
          soundEngine.playFishSplash();
          if (sp) {
            setProgress((prev) => addDiscovery(prev, sp.id));
            setActiveHabitatId(null);
            setFeedNotice(null);
            setInspectedEntity({ kind: 'fish', species: sp });
          }
        }
        return;
      }
    }

    // 3. Tapping walkable island land / paths / bridge / pier walks the fisherman right there!
    if (isWalkableLand(worldPt)) {
      if (walkFishermanTo(sim, worldPt, true)) {
        setActiveHabitatId(null);
        setInspectedEntity(null);
        setFeedNotice(null);
      }
      return;
    }

    // 4. Otherwise, tapping water spawns ripple & startles nearby fish!
    const clickedHabitat = findHabitatAtPoint(worldPt);
    if (clickedHabitat) {
      spawnRipple(sim, worldPt.x, worldPt.y, 34, 'rgba(235, 252, 255, 0.85)');
      soundEngine.playWaterRipple();
      for (const fish of sim.fishes) {
        if (Math.hypot(fish.x - worldPt.x, fish.y - worldPt.y) < 0.085) {
          fish.burstTimer = 0.9;
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (gameMode !== 'playing') return;
    const zoomDelta = e.deltaY < 0 ? 0.22 : -0.22;
    const cam = simRef.current.camera;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.targetZoom + zoomDelta));
    setCameraFocus(cam, cam.targetCenterX, cam.targetCenterY, nextZoom, viewportRef.current);
  };

  const activeHabitat = activeHabitatId ? getHabitatById(activeHabitatId) : null;
  const claimableQuestCount = BOTTLE_QUESTS.filter((q) => {
    const v = evaluateQuestProgress(q, progress);
    return v.completed && !v.claimed;
  }).length;

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#146273]">
      {/* Isolated Full-Viewport 60fps Canvas Stage */}
      <canvas
        ref={canvasRef}
        data-testid="island-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={(e) => {
          activePointersRef.current.delete(e.pointerId);
          if (activePointersRef.current.size === 0) {
            dragRef.current.active = false;
            dragRef.current.moved = false;
            pinchedRef.current = false;
            setFishingReelInput(simRef.current, false);
          }
        }}
        onWheel={handleWheel}
        className="block w-full h-full touch-none"
      />

      {/* World-Space Location Markers in Overview Zoom */}
      {gameMode === 'playing' &&
        isOverviewZoom &&
        !activeHabitat &&
        !inspectedEntity &&
        !fightingUi && (
          <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
            {HABITATS.map((h) => {
              const pos = pinPositions[h.id];
              if (!isPinInsideSafeViewport(pos, viewportRef.current)) {
                return null;
              }
              const solved = progress.solvedQuizzes.includes(h.id);
              const kingMarked = activeBuffsUi.egretKingHabitat === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleFocusHabitat(h.id)}
                  style={{
                    transform: `translate(${Math.round(pos.x)}px, ${Math.round(pos.y)}px) translate(-50%, -50%)`,
                  }}
                  className={`parchment-chip pointer-events-auto absolute top-0 left-0 px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-semibold hover:bg-[#fffbf0] active:scale-95 transition-transform cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    kingMarked ? 'text-[#8c5409] ring-2 ring-[#e6b44c]' : 'text-[#2d241b]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: kingMarked
                        ? '#d98a1a'
                        : solved
                          ? '#1f8a70'
                          : h.accentColor,
                    }}
                  />
                  <span>{kingMarked ? `${h.name} · 鱼王` : h.name}</span>
                </button>
              );
            })}
          </div>
        )}

      {/* Title Screen Overlay */}
      {gameMode === 'title' && (
        <TitleOverlay
          onStart={handleStartGame}
          discoveredCount={progress.discoveredIds.length}
          totalCount={TOTAL_DISCOVERABLE_COUNT}
        />
      )}

      {/* Mobile Floating Right-Edge Zoom Rail (keeps bottom dock wide & thumb-friendly) */}
      {gameMode === 'playing' && !showFieldGuide && !showBottleModal && (
        <div
          aria-label="地图缩放控制"
          className="md:hidden fixed right-2.5 top-[42%] -translate-y-1/2 z-20 pointer-events-auto dark-timber-bar p-1 rounded-2xl flex flex-col items-center gap-1"
        >
          <button
            type="button"
            onClick={() => handleZoomBy(0.35)}
            aria-label="放大地图"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#f7f1e3] active:bg-[#31484c] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomBy(-0.35)}
            aria-label="缩小地图"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#f7f1e3] active:bg-[#31484c] transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="重置全景视角"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#f7f1e3] active:bg-[#31484c] transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Playing HUD Perimeter (>=85% viewport unobstructed) */}
      {gameMode !== 'title' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-3 sm:px-4 md:px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] md:py-5">
          {/* Top Row: Left Title Lockup + Right Progress & Utility Controls */}
          <div className="flex items-center sm:items-start justify-between gap-2 sm:gap-4">
            {/* Top-Left Title Lockup */}
            <div className="pointer-events-none min-w-0 shrink">
              <h1
                className="font-display text-lg sm:text-2xl md:text-3xl font-bold tracking-wide text-[#fbf7ec] whitespace-nowrap leading-tight"
                style={{ textShadow: '0 2px 10px rgba(8, 25, 34, 0.72)' }}
              >
                汐屿鱼歌
              </h1>
              <p
                className="hidden sm:block text-xs text-[#e5decb] tracking-wider mt-0.5"
                style={{ textShadow: '0 1px 6px rgba(8, 25, 34, 0.78)' }}
              >
                点击陆地或 WASD 漫步小岛
              </p>
            </div>

            {/* Top-Right Compact Utility Cluster (fits cleanly on 360px-390px phones) */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                aria-label={`漂流瓶与渔具铺，当前${progress.shells}贝壳币`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setJustPickedBottle(false);
                  setShowBottleModal(true);
                }}
                className="dark-timber-bar min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-medium text-[#f7f1e3] hover:bg-[#26393c] active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
              >
                <Mail className="w-4 h-4 text-[#f0c76e] shrink-0" />
                <span className="hidden sm:inline">漂流瓶</span>
                <span className="text-[#f0c76e] font-semibold tabular-nums">
                  {claimableQuestCount > 0 ? (
                    `${claimableQuestCount}可领`
                  ) : (
                    <>
                      <span className="hidden sm:inline">贝壳 </span>
                      {progress.shells}
                    </>
                  )}
                </span>
              </button>

              <button
                type="button"
                aria-label={`生态图鉴，已收集${progress.discoveredIds.length}/${TOTAL_DISCOVERABLE_COUNT}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowFieldGuide(true);
                }}
                className="dark-timber-bar min-h-[40px] sm:min-h-0 px-2.5 sm:px-3.5 py-2 rounded-xl text-xs font-medium text-[#f7f1e3] hover:bg-[#26393c] active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-[#e8be6c] shrink-0" />
                <span className="hidden sm:inline">生态图鉴</span>
                <span className="text-[#e8be6c] font-semibold tabular-nums">
                  {progress.discoveredIds.length}/{TOTAL_DISCOVERABLE_COUNT}
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setTimeOfDay((prev) => (prev === 'day' ? 'dusk' : 'day'));
                  soundEngine.playUiChime(true);
                }}
                aria-label={timeOfDay === 'day' ? '切换傍晚点灯模式' : '切换晴日白天模式'}
                className="dark-timber-bar w-10 h-10 sm:w-auto sm:h-auto sm:px-3 sm:py-2 rounded-xl text-xs font-medium text-[#f7f1e3] hover:bg-[#26393c] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {timeOfDay === 'day' ? (
                  <>
                    <Moon className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#f5d27a]" />
                    <span className="hidden sm:inline">傍晚点灯</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#f7c865]" />
                    <span className="hidden sm:inline">回到白天</span>
                  </>
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMuted(soundEngine.toggleMute());
                }}
                aria-label={muted ? '开启音效' : '静音'}
                className="dark-timber-bar w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[#f7f1e3] hover:bg-[#26393c] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setGameMode('paused');
                }}
                aria-label="暂停与进度"
                className="dark-timber-bar w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[#f7f1e3] hover:bg-[#26393c] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Brief Warm Floating Toast for Milestone Rewards */}
          {toastMessage && (
            <div className="pointer-events-none mx-auto max-w-[92vw]">
              <div className="parchment-chip px-3.5 py-2 rounded-xl text-xs font-semibold text-[#262018] shadow-md text-center">
                {toastMessage}
              </div>
            </div>
          )}

          {/* Bottom Region: Contextual Card + Bottom Habitat Navigation Dock + Zoom Controls */}
          <div className="flex flex-col items-center gap-2 sm:gap-3 w-full">
            {/* Active Bite Urgent Quick Action Banner when no Habitat Card is open */}
            {fishermanUi.phase === 'biting' && !activeHabitat && (
              <div className="pointer-events-auto max-w-full">
                <button
                  type="button"
                  onClick={handleStartDuel}
                  className={`min-h-[44px] px-4 sm:px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold shadow-lg active:scale-[0.98] transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                    fishermanUi.hookedIsKing
                      ? 'bg-[#c97e12] hover:bg-[#b26c0c]'
                      : 'bg-[#d9483b] hover:bg-[#c53a2d]'
                  }`}
                >
                  <Fish className="w-4 h-4 shrink-0" />
                  <span>
                    {fishermanUi.hookedIsKing
                      ? `${getHabitatById(fishermanUi.habitatId).name}传说鱼王咬钩！点击遛鱼`
                      : `${getHabitatById(fishermanUi.habitatId).name}鱼咬钩啦 · 点击遛鱼！`}
                  </span>
                </button>
              </div>
            )}

            {/* Interactive Reeling Tension Duel Panel while Fighting a Hooked Fish */}
            {fishermanUi.phase === 'fighting' && fightingUi && (
              <FishingDuelPanel
                fighting={fightingUi}
                habitatId={fishermanUi.habitatId}
                rodTier={progress.rodTier}
                hasDeerCalm={activeBuffsUi.deerCalmCharges > 0}
                onReelStart={() => setFishingReelInput(simRef.current, true)}
                onReelEnd={() => setFishingReelInput(simRef.current, false)}
              />
            )}

            {/* Focused Habitat Card or Clicked Creature Detail Card */}
            {!fightingUi && activeHabitat && (
              <HabitatCard
                habitat={activeHabitat}
                species={getSpeciesByHabitat(activeHabitat.id)}
                discoveredIds={progress.discoveredIds}
                quizSolved={progress.solvedQuizzes.includes(activeHabitat.id)}
                selectedOption={quizSelections[activeHabitat.id] ?? null}
                onSelectQuizOption={handleSelectQuizOption}
                onSelectSpecies={handleFocusFishSpecies}
                selectedBait={selectedBait}
                baitCounts={progress.baits}
                onSelectBait={setSelectedBait}
                egretMarkedHere={activeBuffsUi.egretKingHabitat === activeHabitat.id}
                onCastFishing={handleCastFishing}
                onReelIn={handleStartDuel}
                fishermanPhase={fishermanUi.phase}
                fishermanHabitatId={fishermanUi.habitatId}
                onClose={handleResetView}
              />
            )}

            {!fightingUi && !activeHabitat && inspectedEntity && (
              <SpeciesDetailCard
                entity={inspectedEntity}
                animalBondLevel={
                  inspectedEntity.kind === 'animal'
                    ? (progress.animalBonds[inspectedEntity.animal.id] ?? 0)
                    : 0
                }
                bestLengthCm={
                  inspectedEntity.kind === 'fish'
                    ? progress.bestLengths[inspectedEntity.species.id]
                    : undefined
                }
                feedNotice={feedNotice}
                onFeedAnimal={handleFeedAnimal}
                onTriggerAgain={() => {
                  if (inspectedEntity.kind === 'animal') {
                    triggerAnimalReaction(simRef.current, inspectedEntity.animal.id);
                    soundEngine.playAnimalVoice(inspectedEntity.animal.kind);
                  } else if (inspectedEntity.kind === 'fish') {
                    const inst = simRef.current.fishes.find(
                      (f) => f.speciesId === inspectedEntity.species.id
                    );
                    if (inst) triggerFishReaction(simRef.current, inst.instanceId);
                    soundEngine.playFishSplash();
                  } else {
                    const tip = greetFisherman(simRef.current, tipCounterRef.current++);
                    const nearbyHabitatId =
                      simRef.current.fisherman.phase === 'idle' &&
                      simRef.current.fisherman.pendingAction?.type !== 'fish'
                        ? findNearestHabitatToPoint({
                            x: simRef.current.fisherman.x,
                            y: simRef.current.fisherman.y,
                          })
                        : simRef.current.fisherman.habitatId;
                    soundEngine.playUiChime(true);
                    setInspectedEntity({
                      kind: 'fisherman',
                      habitatId: nearbyHabitatId,
                      tip,
                    });
                  }
                }}
                onFishHabitat={(habitatId) => {
                  handleCastFishing(habitatId);
                }}
                onClose={() => {
                  setInspectedEntity(null);
                  setFeedNotice(null);
                }}
              />
            )}

            {/* Bottom Navigation Dock Row */}
            <div className="w-full flex items-center md:items-end justify-between gap-2 md:gap-3">
              {/* Left quick fisherman cast button (visible on BOTH mobile & desktop!) */}
              <div className="pointer-events-auto flex items-center shrink-0">
                <button
                  type="button"
                  disabled={fishermanUi.phase === 'fighting'}
                  aria-label={
                    fishermanUi.phase === 'biting'
                      ? '开始遛鱼'
                      : `就近抛竿，水域：${getHabitatById(activeHabitatId ?? fishermanUi.habitatId).name}`
                  }
                  onClick={() => {
                    if (fishermanUi.phase === 'biting') {
                      handleStartDuel();
                    } else if (fishermanUi.phase !== 'fighting') {
                      const targetHabitat =
                        activeHabitatId ??
                        findNearestHabitatToPoint({
                          x: simRef.current.fisherman.x,
                          y: simRef.current.fisherman.y,
                        });
                      handleCastFishing(targetHabitat);
                    }
                  }}
                  className={`min-h-[44px] md:min-h-0 px-3 md:px-3.5 py-2 rounded-2xl md:rounded-xl text-xs font-semibold active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    fishermanUi.phase === 'biting'
                      ? fishermanUi.hookedIsKing
                        ? 'bg-[#c97e12] hover:bg-[#b26c0c] text-white shadow-md'
                        : 'bg-[#d9483b] hover:bg-[#c63b2f] text-white shadow-md'
                      : 'dark-timber-bar text-[#f7f1e3] hover:bg-[#26393c]'
                  }`}
                >
                  <Fish className="w-4 h-4 md:w-3.5 md:h-3.5 text-[#f0c76e] shrink-0" />
                  <span className="md:hidden">
                    {fishermanUi.phase === 'biting'
                      ? '遛鱼！'
                      : fishermanUi.phase === 'fighting'
                        ? '搏斗中'
                        : fishermanUi.phase === 'waiting' || fishermanUi.phase === 'casting'
                          ? '候鱼中'
                          : '抛竿'}
                  </span>
                  <span className="hidden md:inline">
                    {fishermanUi.phase === 'biting'
                      ? '开始遛鱼！'
                      : fishermanUi.phase === 'fighting'
                        ? '遛鱼搏斗中…'
                        : fishermanUi.phase === 'waiting' || fishermanUi.phase === 'casting'
                          ? '静候鱼咬钩…'
                          : `渔翁抛竿 · ${getHabitatById(activeHabitatId ?? fishermanUi.habitatId).name}`}
                  </span>
                </button>
              </div>

              {/* Center Floating Habitat Dock (horizontally touch-scrollable on narrow phones) */}
              <nav
                aria-label="海岛五大水域导航"
                className="dark-timber-bar pointer-events-auto flex-1 md:flex-none md:mx-auto min-w-0 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-2xl flex items-center gap-1 overflow-x-auto scrollbar-none max-w-full"
              >
                {HABITATS.map((h) => {
                  const isActive = activeHabitatId === h.id;
                  const solved = progress.solvedQuizzes.includes(h.id);
                  const kingHere = activeBuffsUi.egretKingHabitat === h.id;
                  return (
                    <button
                      key={h.id}
                      ref={(el) => {
                        habitatBtnRefs.current[h.id] = el;
                      }}
                      type="button"
                      onClick={() => handleFocusHabitat(h.id)}
                      className={`min-h-[38px] md:min-h-0 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-medium active:scale-95 transition-all cursor-pointer flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#f4ebd8] text-[#241d17] font-semibold'
                          : 'text-[#e9e2d2] hover:bg-[#31484c]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: kingHere
                            ? '#f5b83d'
                            : solved
                              ? '#34d399'
                              : h.accentColor,
                        }}
                      />
                      <span>{h.name}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Bottom-Right Zoom & Reset Controls (Desktop/Tablet md+ only; mobile uses right-edge rail) */}
              <div className="dark-timber-bar pointer-events-auto hidden md:flex p-1 rounded-xl items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleZoomBy(0.35)}
                  aria-label="放大地图"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#f7f1e3] hover:bg-[#31484c] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZoomBy(-0.35)}
                  aria-label="缩小地图"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#f7f1e3] hover:bg-[#31484c] transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  aria-label="重置全景视角"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#f7f1e3] hover:bg-[#31484c] transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drift Bottle Quest & Tackle Shop Modal */}
      {showBottleModal && (
        <BottleQuestModal
          progress={progress}
          justPickedBottle={justPickedBottle}
          onClaimQuest={handleClaimQuest}
          onBuyBait={handleBuyBait}
          onUpgradeRod={handleUpgradeRod}
          onClose={() => {
            setShowBottleModal(false);
            setJustPickedBottle(false);
          }}
        />
      )}

      {/* Field Guide Modal */}
      {showFieldGuide && (
        <FieldGuideModal
          progress={progress}
          onFocusFish={handleFocusFishSpecies}
          onFocusAnimal={handleFocusLandAnimal}
          onFocusHabitat={handleFocusHabitat}
          onClose={() => setShowFieldGuide(false)}
        />
      )}

      {/* Pause Modal */}
      {gameMode === 'paused' && (
        <PauseModal
          progress={progress}
          onResume={() => setGameMode('playing')}
          onResetProgress={() => {
            setProgress(createDefaultProgress());
            setQuizSelections({});
            simRef.current.buffs = {
              egretKingHabitat: null,
              deerCalmCharges: 0,
              frogSwiftCharges: 0,
            };
            setActiveBuffsUi({
              egretKingHabitat: null,
              deerCalmCharges: 0,
              frogSwiftCharges: 0,
            });
            spawnDriftBottle(simRef.current, 0);
            setGameMode('playing');
          }}
          onReturnTitle={() => {
            setActiveHabitatId(null);
            setInspectedEntity(null);
            setShowFieldGuide(false);
            setShowBottleModal(false);
            setGameMode('title');
          }}
        />
      )}
    </main>
  );
}

// Keep unused imports clean; expose species count sanity for tests if needed
export const _SPEC_REF = { speciesCount: FISH_SPECIES.length, tipCount: FISHERMAN_TIPS.length };
