/**
 * Sonic Thrust - 2D Neon Audio Physics Navigator
 * Main Application & Game Loop Orchestrator
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { audio } from './audio/AudioEngine';
import { LocalTrackLoader, LocalUploadResult } from './audio/LocalTrackLoader';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { GameRenderer } from './graphics/GameRenderer';
import { checkAndUnlockTracks } from './utils/trackUnlocks';
import { getEasterEggSave, type EasterEggSave } from './utils/easterEgg';
import {
  GameState,
  DifficultyLevel,
  TrackMetadata,
  GameOptions,
  GameStats,
  PowerUpType,
  PowerUpAnnouncement
} from './types/game';
import { TitleMenu } from './components/TitleMenu';
import { GameHUD, GameHUDHandle } from './components/GameHUD';
import { PauseModal } from './components/PauseModal';
import { EndGameModal } from './components/EndGameModal';

const DEFAULT_TRACKS: TrackMetadata[] = [
  {
    "id": "classical-cybernetic",
    "title": "Classical Cybernetic",
    "artist": "miguelius",
    "filename": "Classical Cybernetic.mp3",
    "estimatedBpm": 130,
    "duration": 245,
    "description": "Fusão eletrizante entre música clássica barroca e synthwave cibernético de alta voltagem.",
    "isProcedural": false
  },
  {
    "id": "cuig-noimead-eile",
    "title": "Cúig Nóiméad Eile",
    "artist": "miguelius",
    "filename": "Cúig Nóiméad Eile.mp3",
    "estimatedBpm": 128,
    "duration": 265,
    "description": "Viagem rítmica envolvente com influências celtas futuristas e batida pulsante.",
    "isProcedural": false
  },
  {
    "id": "high-tech-cello",
    "title": "High Tech Cello",
    "artist": "miguelius",
    "filename": "High Tech Cello.mp3",
    "estimatedBpm": 132,
    "duration": 239,
    "description": "Violoncelo futurista hiper-processado sobre graves analógicos e ritmo cortante.",
    "isProcedural": false
  },
  {
    "id": "no-fear-no-ending",
    "title": "No Fear, No Ending",
    "artist": "miguelius",
    "filename": "No Fear, No Ending.mp3",
    "estimatedBpm": 135,
    "duration": 245,
    "description": "Hino épico acelerado com guitarras sintetizadas e percussão enérgica para corridas de alta velocidade.",
    "isProcedural": false
  },
  {
    "id": "o-compasso-da-saudade",
    "title": "O Compasso da Saudade",
    "artist": "miguelius",
    "filename": "O Compasso da Saudade.mp3",
    "estimatedBpm": 120,
    "duration": 230,
    "description": "Melodia emotiva e nostálgica pontuada por batidas espaciais e atmosferas etéreas.",
    "isProcedural": false
  },
  {
    "id": "hyper-drive",
    "title": "Hyper-Drive",
    "artist": "miguelius",
    "filename": "Hyper-Drive.mp3",
    "estimatedBpm": 140,
    "duration": 268,
    "description": "Turbo synthwave a alta velocidade com arpeggios cortantes e graves em overdrive.",
    "isProcedural": false
  },
  {
    "id": "sonic-drift",
    "title": "Sonic Drift",
    "artist": "miguelius",
    "filename": "Sonic Drift.mp3",
    "estimatedBpm": 118,
    "duration": 249,
    "description": "Synthwave flutuante e cinematográfico, com grooves largos e atmosfera de estrada noturna.",
    "isProcedural": false
  },
  {
    "id": "sonic-drive",
    "title": "Sonic Drive",
    "artist": "miguelius",
    "filename": "Sonic Drive.mp3",
    "estimatedBpm": 126,
    "duration": 202,
    "description": "Corrida eletro-combustível com batida firme e linhas de baixo em ascensão contínua.",
    "isProcedural": false
  },
  {
    "id": "soundwave-drift",
    "title": "Soundwave Drift",
    "artist": "miguelius",
    "filename": "Soundwave Drift.mp3",
    "estimatedBpm": 85,
    "duration": 218,
    "description": "Viagem cósmica serena com harpas etéreas, sintetizadores ambientais e coro imersivo.",
    "isProcedural": false
  },
  {
    "id": "the-flight-has-ended",
    "title": "The flight... has ended",
    "artist": "miguelius",
    "filename": "The flight... has ended.mp3",
    "estimatedBpm": 96,
    "duration": 107,
    "description": "Coda melódica contemplativa com atmosfera de encerramento — ritmo lento e introspetivo.",
    "isProcedural": false
  },
  {
    "id": "redux-abyssum",
    "title": "Redux Abyssum",
    "artist": "Abyss Project",
    "filename": "Redux Abyssum.mp3",
    "estimatedBpm": 128,
    "duration": 300,
    "description": "Faixa synthwave abissal com graves profundos e pulsos rítmicos que criam uma atmosfera imersiva.",
    "isProcedural": false
  },
  {
    "id": "neo-dreams",
    "title": "Neo Dreams",
    "artist": "miguelius",
    "filename": "Neon Dreams (Dev's Secret Sound).mp3",
    "estimatedBpm": 122,
    "duration": 228,
    "description": "Faixa secreta desbloqueada ao completar qualquer faixa no modo PRO. Sintetizadores oníricos, graves suaves e melodia que flutua como memórias de neon.",
    "isProcedural": false,
    "unlockCondition": {
      "mode": "PRO",
      "description": "Completa qualquer faixa no modo PRO para desbloquear"
    },
    "secret": true
  },
  {
    "id": "ocd-dilacerado",
    "title": "OCD Dilacerado",
    "artist": "miguelius",
    "filename": "OCD Dilacerado.mp3",
    "estimatedBpm": 143,
    "duration": 330,
    "description": "Faixa secreta desbloqueada ao vencer no modo EXTREME. Explosão dramática pós-rock com violoncelo dilacerante e grito operático contra o caos da desordem.",
    "isProcedural": false,
    "unlockCondition": {
      "mode": "EXTREME",
      "description": "Completa qualquer faixa no modo EXTREME para desbloquear"
    },
    "secret": true
  },
  {
    "id": "welcome-to-oasis",
    "title": "Welcome to the OASIS",
    "artist": "Sonic Thrust Labs",
    "filename": "Welcome to the OASIS.mp3",
    "estimatedBpm": 128,
    "duration": 240,
    "description": "Faixa exclusiva do Modo OASIS — synthwave retro com batida constante e atmosfera de túnel oculto. Só disponível quando o Modo OASIS está ativo.",
    "isProcedural": false,
    "secret": true,
    "oasisOnly": true
  }
];

const POWER_UP_ANNOUNCEMENTS: Record<PowerUpType, { title: string; subtitle: string; color: string; borderColor: string; glowColor: string }> = {
  ETHEREAL: {
    title: 'Tu és um fantasma!',
    subtitle: 'Atravessa todos os obstáculos por 6 segundos',
    color: 'text-fuchsia-300',
    borderColor: 'border-fuchsia-400',
    glowColor: 'rgba(217, 70, 239, 0.9)'
  },
  SHIELD: {
    title: 'Escudo de Fase Ativado!',
    subtitle: 'Proteção impenetrável contra a próxima colisão',
    color: 'text-cyan-300',
    borderColor: 'border-cyan-400',
    glowColor: 'rgba(0, 240, 255, 0.9)'
  },
  DAMPER: {
    title: 'Amortecedor Sónico Ativado!',
    subtitle: 'O túnel deixa de pulsar com a música — deformação reduzida em 78% durante 6s',
    color: 'text-emerald-300',
    borderColor: 'border-emerald-400',
    glowColor: 'rgba(34, 197, 94, 0.9)'
  },
  LOW_G: {
    title: 'Gravidade Reduzida!',
    subtitle: 'Surto de microgravidade — voo ultra-leve por 5 segundos',
    color: 'text-yellow-300',
    borderColor: 'border-yellow-400',
    glowColor: 'rgba(250, 204, 21, 0.9)'
  },
  PULSE: {
    title: 'Pulso Sónico Disparado!',
    subtitle: 'Onda de choque que desativa lasers e minas de ressonância',
    color: 'text-cyan-300',
    borderColor: 'border-cyan-400',
    glowColor: 'rgba(6, 182, 212, 0.9)'
  },
  INVULNERABLE: {
    title: 'Invulnerabilidade Total!',
    subtitle: 'Imunidade completa contra todos os danos por 3.5 segundos',
    color: 'text-rose-300',
    borderColor: 'border-rose-500',
    glowColor: 'rgba(244, 63, 94, 0.9)'
  },
  CHRONO_DILATION: {
    title: 'Distorção Temporal Ativada!',
    subtitle: 'Câmara lenta a 50% — reflexos hiper-acelerados por 5 segundos',
    color: 'text-teal-300',
    borderColor: 'border-teal-400',
    glowColor: 'rgba(20, 184, 166, 0.9)'
  },
  SINGULARITY: {
    title: 'Singularidade Gravitacional!',
    subtitle: 'Vórtice atrai todos os orbes e cristais de ressonância',
    color: 'text-purple-300',
    borderColor: 'border-purple-400',
    glowColor: 'rgba(168, 85, 247, 0.9)'
  }
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [tracks, setTracks] = useState<TrackMetadata[]>(DEFAULT_TRACKS);
  const [selectedTrack, setSelectedTrack] = useState<TrackMetadata | null>(DEFAULT_TRACKS[0]);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('NORMAL');
  const [options, setOptions] = useState<GameOptions>({
    driftCompensation: true,
    musicVolume: 0.85,
    sfxVolume: 0.8
  });
  const [activeAnnouncement, setActiveAnnouncement] = useState<PowerUpAnnouncement | null>(null);
  const announcementTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [previewingTrackId, setPreviewingTrackId] = useState<string | null>(null);
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);

  // Final stats snapshot for EndGameModal
  const [hudStats, setHudStats] = useState<GameStats>({
    distanceTravelled: 0,
    totalDistance: 18000,
    percentCompleted: 0,
    timeElapsed: 0,
    totalDuration: 96,
    timePenalty: 0,
    maxSpeed: 0,
    shieldsUsed: 0,
    powerUpsCollected: 0,
    currentBpm: 132
  });

  // Direct HUD DOM Ref Handle (Technical Proposal 1: Zero React reconciliation during flight)
  const hudHandleRef = useRef<GameHUDHandle | null>(null);

  // Fixed Timestep Accumulator (Fase 2: Deterministic physics independent of display refresh rate)
  const FIXED_DT = 1 / 60;
  const accumulatorRef = useRef<number>(0);

  // Canvas & Engine References
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);
  const worldRef = useRef<PhysicsWorld | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Input states
  const keysHeld = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const countTickLastSecRef = useRef<number>(-1);
  const timeUpRef = useRef(false);
  const missionElapsedRef = useRef<number>(0);

  // Monotonic token guarding the async track-preview flow: after every await we
  // re-check it so a superseded request can never resolve and play a stale track.
  const previewRequestRef = useRef(0);
  const [outOfTime, setOutOfTime] = useState(false);
  const [isStartingMission, setIsStartingMission] = useState(false);
  // Easter Egg persistent save — single source of truth for OASIS / DeLorean
  // chrome across menu, HUD and PhysicsWorld. Updated by menu toggles and by
  // the in-game unlock callback so the UI is never a stale mount snapshot.
  const [easterSave, setEasterSaveState] = useState<EasterEggSave>(getEasterEggSave);

  // OASIS-only track filter: when OASIS mode is active, only "Welcome to the OASIS"
  // is available (all other tracks are grayed out/disabled). When OASIS is off,
  // the OASIS track disappears from the catalog entirely.
  const filteredTracks = useMemo(() => {
    if (easterSave.oasisMode) {
      return tracks.filter((t) => t.oasisOnly);
    }
    return tracks.filter((t) => !t.oasisOnly);
  }, [tracks, easterSave.oasisMode]);

  // Force selectedTrack to the OASIS track when OASIS mode activates; revert to a
  // normal track when OASIS deactivates. Only sets selectedTrack (does NOT play
  // audio) — the user picks when to start the mission.
  // Depends only on easterSave.oasisMode + filteredTracks (not selectedTrack) so
  // it always runs when the toggle changes, regardless of current selection.
  useEffect(() => {
    if (easterSave.oasisMode) {
      const oasisTrack = filteredTracks.find((t) => t.oasisOnly);
      if (oasisTrack) {
        setSelectedTrack(oasisTrack);
      }
    } else if (selectedTrack?.oasisOnly) {
      const next = filteredTracks[0] ?? null;
      if (next) {
        setSelectedTrack(next);
      }
    }
  }, [easterSave.oasisMode, filteredTracks]);

  const touchesHeld = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const touchMapRef = useRef<Map<number, 'left' | 'right'>>(new Map());

  // Latest-callback ref so the stable keyboard listener never captures
  // stale mission parameters (selectedTrack / difficulty / options).
  const startMissionRef = useRef<() => void>(() => {});

  // 1. Fetch available tracks: /tracks/tracks.json + locally uploaded (IndexedDB)
  useEffect(() => {
    let isMounted = true;
    audio.preloadMenuMusic().catch(() => {});
    audio.preloadGameOverJingle().catch(() => {});
    const fetchManifest = async () => {
      // Remote manifest (bundled catalog), with bundled fallback
      let remote: TrackMetadata[] = DEFAULT_TRACKS;
      try {
        const response = await fetch(import.meta.env.BASE_URL + 'tracks/tracks.json');
        if (response.ok) {
          const data: TrackMetadata[] = await response.json();
          if (Array.isArray(data) && data.length > 0) remote = data;
        }
      } catch {
        // Safe fallback to bundled DEFAULT_TRACKS
      }
      // Player-uploaded tracks persist only in this browser (IndexedDB)
      let local: TrackMetadata[] = [];
      try {
        local = await LocalTrackLoader.listLocalTracks();
      } catch {
        // Storage unavailable (e.g. private browsing) — bundled catalog only
      }
      if (!isMounted) return;
      const merged = [...remote, ...local];
      if (merged.length > 0) {
        setTracks(merged);
        setSelectedTrack((prev) => {
          if (prev && prev.id !== DEFAULT_TRACKS[0].id) {
            return prev;
          }
          return merged[0];
        });
      }
    };
    fetchManifest();
    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Player uploads: decode + persist locally (IndexedDB), then merge into
   * the selectable catalog. Returns the per-file outcome for UI feedback.
   */
  const handleAddLocalTracks = useCallback(async (files: File[]): Promise<LocalUploadResult> => {
    const result = await LocalTrackLoader.addLocalFiles(files);
    if (result.added.length > 0) {
      setTracks((prev) => [...prev, ...result.added]);
    }
    return result;
  }, []);

  /** Removes a player-uploaded track from IndexedDB and the catalog. */
  const handleDeleteLocalTrack = async (id: string) => {
    await LocalTrackLoader.deleteLocalTrack(id);
    const remaining = tracks.filter((t) => t.id !== id);
    setTracks(remaining);
    setSelectedTrack((sel) => {
      if (sel && sel.id !== id) return sel;
      // Deleted track was selected: fall back to the first surviving entry
      return remaining[0] ?? null;
    });
  };

  // 2. Audio volume syncing
  useEffect(() => {
    audio.setVolumes(options.musicVolume, options.sfxVolume);
  }, [options.musicVolume, options.sfxVolume]);

  // Preload selected track in background so start mission is instant
  useEffect(() => {
    if (gameState === 'MENU' && selectedTrack) {
      audio.preloadTrack(selectedTrack).catch(() => {});
    }
  }, [gameState, selectedTrack]);

  // 3. Menu Music Management: plays procedural soundtrack on menu, pauses on preview, resumes after
  useEffect(() => {
    if (gameState !== 'MENU') return;

    audio.setOnTrackEnded(() => {
      setPreviewingTrackId(null);
      setLoadingTrackId(null);
      if (!audio.isMenuMusicMuted()) {
        audio.resumeMenuMusic();
      }
    });

    const tryStartMenuMusic = async () => {
      if (gameState === 'MENU' && !previewingTrackId && !audio.isTrackPlaying() && !audio.isMenuMusicMuted()) {
        await audio.playMenuMusic();
      }
    };

    const handleUserInteraction = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button[title*="escuta"], button[title*="Pré-escutar"], button[title*="Parar"], button[title*="música"]')) {
        return;
      }
      tryStartMenuMusic();
    };

    window.addEventListener('pointerdown', handleUserInteraction);
    window.addEventListener('keydown', handleUserInteraction);

    tryStartMenuMusic();

    return () => {
      window.removeEventListener('pointerdown', handleUserInteraction);
      window.removeEventListener('keydown', handleUserInteraction);
      // Clear the menu-music resume hook so a stale callback can never fire menu
      // music over gameplay/defeat screens once we leave the menu (C1).
      audio.setOnTrackEnded(null);
    };
  }, [gameState, previewingTrackId]);

  // 4. Responsive Track Preview in Menu (One-click instantaneous switch with Menu Music pause)
  const handlePreviewTrack = async (track: TrackMetadata) => {
    // Monotonic request token: only the LATEST preview request may touch audio
    // state after any await resolves (C2).
    const requestToken = ++previewRequestRef.current;

    // If already playing this track, toggle it off and resume menu music if not muted
    if (previewingTrackId === track.id) {
      audio.stopTrack();
      setPreviewingTrackId(null);
      setLoadingTrackId(null);
      if (!audio.isMenuMusicMuted()) {
        audio.resumeMenuMusic();
      }
      return;
    }

    // Switch instantly: pause menu music, stop old track, and load new one
    audio.pauseMenuMusic();
    audio.stopTrack();
    setPreviewingTrackId(null);
    setLoadingTrackId(track.id);

    try {
      await audio.init();
      if (requestToken !== previewRequestRef.current) return; // superseded while initializing
      const buffer = await audio.loadTrack(track);
      if (requestToken !== previewRequestRef.current) return; // superseded while loading
      audio.pauseMenuMusic(); // Double ensure menu music is silent
      audio.playTrack(buffer, 0);
      setPreviewingTrackId(track.id);
      setLoadingTrackId(null);
    } catch {
      if (requestToken !== previewRequestRef.current) return; // superseded request failed: ignore
      audio.stopTrack();
      setPreviewingTrackId(null);
      setLoadingTrackId(null);
      if (!audio.isMenuMusicMuted()) {
        audio.resumeMenuMusic();
      }
    }
  };


  // 5. Start Mission
  const handleStartMission = async () => {
    if (!selectedTrack || isStartingMission) return;
    setIsStartingMission(true);
    try {
      audio.playButtonSfx();
      audio.silenceAllContinuous();
      audio.stopMenuMusic();
      audio.stopTrack();
      // Defensive: ensure a stale menu-music resume callback can never fire over
      // gameplay audio (C1 — the menu effect cleanup also clears it on commit).
      audio.setOnTrackEnded(null);
      // Invalidate any in-flight preview request so a stale load can't hijack state.
      previewRequestRef.current++;
      setPreviewingTrackId(null);
      setLoadingTrackId(null);

      await audio.init();
      // Preload the Game Over jingle in the background so it's ready instantly
      // when a defeat screen appears (no-throw: failure just disables it).
      audio.preloadGameOverJingle();
      const trackBuffer = await audio.loadTrack(selectedTrack);
      const trackDuration = trackBuffer.duration || selectedTrack.duration || 90;
      const trackBpm = selectedTrack.estimatedBpm || 135;

      // Create Physics World with music-seeded terrain derived from track ID and BPM
      const newWorld = new PhysicsWorld(
        difficulty,
        trackDuration,
        selectedTrack.id,
        trackBpm,
        options.driftCompensation
      );
      newWorld.stats.currentBpm = trackBpm;
      // Easter Egg (v1.39.0): PhysicsWorld's constructor restores the persisted
      // easter-egg save (oasisMode / deloreanSkin / fragments) — no duplicate read here.
      countTickLastSecRef.current = -1; // reset countdown tick state for the new mission
      timeUpRef.current = false;
      missionElapsedRef.current = 0;
      setOutOfTime(false);

      // Attach callbacks
      newWorld.onWallScrape = (scrapeX, scrapeY, shipVx, isCeiling, intensity) => {
        if (rendererRef.current) {
          rendererRef.current.emitWallScrape(scrapeX, scrapeY, shipVx, isCeiling, intensity);
        }
        audio.updateRadarClicks(intensity);
      };

      // Shield Generator v1.35.0: risky close-flight scraped a full charge into a free Phase Shield
      newWorld.onShieldGenerated = () => {
        audio.playPowerUpSfx('SHIELD');
        if (rendererRef.current) {
          rendererRef.current.emitGeneratorShieldCharged(newWorld.ship.x, newWorld.ship.y);
        }
        if (announcementTimerRef.current) {
          clearTimeout(announcementTimerRef.current);
        }
        setActiveAnnouncement({
          title: 'FASE SHIELD GERADA!',
          subtitle: 'GERADOR CARREGADO pela pilotagem arriscada — voa perto das paredes para carregar!',
          type: 'SHIELD',
          color: 'text-amber-300',
          borderColor: 'border-amber-400',
          glowColor: 'rgba(251, 191, 36, 0.95)',
          id: Date.now()
        });
        announcementTimerRef.current = setTimeout(() => {
          setActiveAnnouncement(null);
        }, 3000);
      };

      newWorld.onShipDestroyed = () => {
        // Silence continuous thrusters immediately and fade out track as punishment
        const finalStats = { ...newWorld.stats, timeElapsed: missionElapsedRef.current + newWorld.stats.timePenalty };
        setHudStats(finalStats);
        audio.silenceAllContinuous();
        audio.fadeOutAndStopTrack(0.85);
        audio.playExplosionSfx();
        if (rendererRef.current) {
          rendererRef.current.emitExplosion(newWorld.ship.x, newWorld.ship.y);
        }
        setTimeout(() => {
          audio.playGameOverJingle();
          setGameState('GAMEOVER');
        }, 700);
      };

      newWorld.onShipDamaged = (_remainingLives, _penaltySec) => {
        audio.playDamageSfx();
        if (rendererRef.current) {
          rendererRef.current.emitShieldAbsorb(newWorld.ship.x, newWorld.ship.y);
        }
      };

      newWorld.onShieldAbsorbed = () => {
        audio.playShieldHitSfx();
        if (rendererRef.current) {
          rendererRef.current.emitShieldAbsorb(newWorld.ship.x, newWorld.ship.y);
        }
      };

      newWorld.onPowerUpCollected = (type) => {
        audio.playPowerUpSfx(type);
        if (announcementTimerRef.current) {
          clearTimeout(announcementTimerRef.current);
        }
        const announcementData = POWER_UP_ANNOUNCEMENTS[type];
        if (announcementData) {
          setActiveAnnouncement({
            ...announcementData,
            type,
            id: Date.now()
          });
          announcementTimerRef.current = setTimeout(() => {
            setActiveAnnouncement(null);
          }, 3000);
        }
        if (rendererRef.current) {
          const colorMap: Record<PowerUpType, string> = {
            SHIELD: '#00f0ff',
            DAMPER: '#00ff88',
            LOW_G: '#ffd700',
            PULSE: '#06b6d4',
            ETHEREAL: '#a855f7',
            INVULNERABLE: '#ff0055',
            CHRONO_DILATION: '#14b8a6',
            SINGULARITY: '#c084fc'
          };
          rendererRef.current.emitPowerUpCollect(newWorld.ship.x, newWorld.ship.y, colorMap[type]);
        }
      };

      // Easter Egg Left Tunnel (v1.39.0): code fragment collected
      newWorld.onCodeFragmentCollected = (_fragmentId, totalCollected) => {
        // Refresh App-level save so the HUD chrome follows an unlock made mid-flight
        setEasterSaveState(getEasterEggSave());
        audio.playPowerUpSfx('SHIELD'); // fragment collection chime
        if (announcementTimerRef.current) {
          clearTimeout(announcementTimerRef.current);
        }
        const isFinal = totalCollected >= 3;
        setActiveAnnouncement({
          title: isFinal ? 'OASIS DESBLOQUEADO!' : 'FRAGMENTO DE CÓDIGO ENCONTRADO!',
          subtitle: isFinal
            ? 'Modo OASIS + Skin DeLorean disponíveis no menu'
            : `Fragmento ${totalCollected}/3 — voa mais à esquerda para encontrar os restantes`,
          type: 'SHIELD',
          color: 'text-amber-300',
          borderColor: 'border-amber-400',
          glowColor: 'rgba(251, 191, 36, 0.95)',
          id: Date.now()
        });
        announcementTimerRef.current = setTimeout(() => {
          setActiveAnnouncement(null);
        }, 3500);
      };

      newWorld.onGoalReached = () => {
        const finalStats = { ...newWorld.stats, timeElapsed: missionElapsedRef.current + newWorld.stats.timePenalty };
        setHudStats(finalStats);
        audio.silenceAllContinuous();
        audio.setLoopTrack(false);
        audio.playVictorySfx();
        
        // OASIS victory message — OASIS Key Easter Egg
        if (easterSave.oasisMode) {
          if (announcementTimerRef.current) {
            clearTimeout(announcementTimerRef.current);
          }
          setActiveAnnouncement({
            title: 'Nice racing padwan, you were the first to finish!',
            subtitle: 'Chave do OASIS obtida',
            type: 'SHIELD',
            color: 'text-amber-400',
            borderColor: 'border-amber-500',
            glowColor: 'rgba(245, 158, 11, 0.95)',
            id: Date.now()
          });
          announcementTimerRef.current = setTimeout(() => {
            setActiveAnnouncement(null);
          }, 6000);
        }

        // Check for track unlocks based on difficulty completed (only PRO and EXTREME unlock tracks)
        let hasUnlockedTrack = false;
        if (difficulty === 'PRO' || difficulty === 'EXTREME') {
          const newlyUnlocked = checkAndUnlockTracks(difficulty, tracks);
          if (newlyUnlocked.length > 0) {
            hasUnlockedTrack = true;
            // Trigger unlock notification in TitleMenu via event
            window.dispatchEvent(new CustomEvent('tracks-unlocked', { detail: { trackIds: newlyUnlocked } }));
            if (!easterSave.oasisMode) {
              const unlockedTitles = tracks
                .filter(t => newlyUnlocked.includes(t.id))
                .map(t => t.title)
                .join(', ');
              setActiveAnnouncement({
                title: 'NOVA FAIXA DESBLOQUEADA!',
                subtitle: `${unlockedTitles || 'Nova faixa'} disponível no menu`,
                type: 'SHIELD',
                color: 'text-amber-300',
                borderColor: 'border-amber-400',
                glowColor: 'rgba(251, 191, 36, 0.95)',
                id: Date.now()
              });
            }
          }
        }
        
        // Normal runs show the victory modal promptly (1000ms), or 3500ms if a new track was unlocked.
        // OASIS mode stays in the tunnel for 6000ms so the player can view the OASIS Key announcement and portal.
        const victoryDelay = easterSave.oasisMode ? 6000 : (hasUnlockedTrack ? 3500 : 1000);
        setTimeout(() => {
          setGameState('VICTORY');
        }, victoryDelay);
      };

      worldRef.current = newWorld;

      // Start Track Audio
      audio.playTrack(trackBuffer, 0);

      setGameState('PLAYING');
      lastTimeRef.current = performance.now();
    } catch (err) {
      console.error('Failed to start mission:', err);
    } finally {
      setIsStartingMission(false);
    }
  };

  // Keep the latest handleStartMission reachable by the stable keyboard listener
  useEffect(() => {
    startMissionRef.current = handleStartMission;
  });

  // 6. Pause & Resume
  const handlePause = useCallback(() => {
    if (gameState === 'PLAYING') {
      audio.silenceAllContinuous();
      audio.pauseTrack();
      setGameState('PAUSED');
    }
  }, [gameState]);

  const handleResume = useCallback(() => {
    if (gameState === 'PAUSED') {
      audio.resumeTrack();
      setGameState('PLAYING');
      lastTimeRef.current = performance.now();
    }
  }, [gameState]);

  const handleRestart = useCallback(() => {
    if (rendererRef.current) {
      rendererRef.current.reset();
    }
    audio.setLoopTrack(false);
    audio.silenceAllContinuous();
    setOutOfTime(false);
    timeUpRef.current = false;
    missionElapsedRef.current = 0;
    startMissionRef.current();
  }, []);

  const handleExitToMenu = useCallback(() => {
    if (rendererRef.current) {
      rendererRef.current.reset();
    }
    audio.setLoopTrack(false);
    audio.silenceAllContinuous();
    audio.stopTrack();
    setPreviewingTrackId(null);
    setLoadingTrackId(null);
    setGameState('MENU');
    audio.playMenuMusic();
  }, []);

  // 7. Keyboard Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        keysHeld.current.left = true;
      }
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        keysHeld.current.right = true;
      }

      if (e.key === 'Escape') {
        if (gameState === 'PLAYING') handlePause();
        else if (gameState === 'PAUSED') handleResume();
        else if (gameState === 'GAMEOVER' || gameState === 'VICTORY') handleExitToMenu();
      } else if (e.key === 'p' || e.key === 'P') {
        if (gameState === 'PLAYING') handlePause();
        else if (gameState === 'PAUSED') handleResume();
      }

      if ((e.key === ' ' || e.key === 'Enter') && gameState === 'MENU') {
        startMissionRef.current();
      }

      if ((e.key === 'r' || e.key === 'R' || e.key === 'Enter' || e.key === ' ') && (gameState === 'GAMEOVER' || gameState === 'VICTORY')) {
        handleRestart();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        keysHeld.current.left = false;
      }
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        keysHeld.current.right = false;
      }
    };

    const handleBlur = () => {
      keysHeld.current.left = false;
      keysHeld.current.right = false;
      touchesHeld.current.left = false;
      touchesHeld.current.right = false;
      touchMapRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [gameState, handlePause, handleResume, handleRestart]);

  // Reset held input whenever the game state transitions. Prevents a thruster
  // from "sticking" on when a key was pressed while the menu / pause / game-over
  // screens were up and its keyup was missed during the transition.
  useEffect(() => {
    keysHeld.current.left = false;
    keysHeld.current.right = false;
    touchesHeld.current.left = false;
    touchesHeld.current.right = false;
    touchMapRef.current.clear();
  }, [gameState]);

  // 8. Clean Dual-Zone Touch Event Listeners (No visible buttons)
  const updateTouchZones = (e: React.TouchEvent) => {
    if (gameState !== 'PLAYING') return;

    const screenWidth = window.innerWidth;
    let leftActive = false;
    let rightActive = false;

    for (let i = 0; i < e.touches.length; i++) {
      const touch = e.touches[i];
      if (touch.clientX < screenWidth / 2) {
        leftActive = true;
      } else {
        rightActive = true;
      }
    }

    touchesHeld.current.left = leftActive;
    touchesHeld.current.right = rightActive;
  };

  const handleTouchStart = (e: React.TouchEvent) => updateTouchZones(e);
  const handleTouchMove = (e: React.TouchEvent) => updateTouchZones(e);
  const handleTouchEnd = (e: React.TouchEvent) => updateTouchZones(e);
  const handleTouchCancel = (e: React.TouchEvent) => updateTouchZones(e);

  // 9. Canvas Resize & Initialization
  useEffect(() => {
    if (!canvasRef.current) return;
    const renderer = new GameRenderer(canvasRef.current);
    rendererRef.current = renderer;

    const handleResize = () => {
      renderer.resize();
    };

    const handleOrientationChange = () => {
      renderer.resize();
      // Mobile Safari / Chrome sometimes update innerWidth/innerHeight after a slight delay
      setTimeout(() => renderer.resize(), 100);
      setTimeout(() => renderer.resize(), 300);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  // 9.6. Block ACCIDENTAL browser page zoom (v1.34.0)
  // Touchpad pinch and Ctrl+scroll emit `wheel` + ctrlKey, which the browser turns into
  // page zoom that is remembered PER-ORIGIN and silently re-applied on every visit
  // (bug report: menu "suddenly looks zoomed", fixed only by clearing site data).
  // Intercepting those events keeps the UI at the browser's zoom level. Intentional
  // keyboard zoom (Ctrl+/-/0) and the browser zoom UI remain untouched (a11y).
  // `gesturestart` additionally blocks Safari trackpad magnification on macOS.
  useEffect(() => {
    const blockWheelZoom = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
    };
    const blockGestureZoom = (e: Event) => {
      e.preventDefault();
    };
    window.addEventListener('wheel', blockWheelZoom, { passive: false });
    // Safari-only non-standard event; no-op elsewhere
    window.addEventListener('gesturestart', blockGestureZoom);
    window.addEventListener('gesturechange', blockGestureZoom);
    return () => {
      window.removeEventListener('wheel', blockWheelZoom);
      window.removeEventListener('gesturestart', blockGestureZoom);
      window.removeEventListener('gesturechange', blockGestureZoom);
    };
  }, []);

  // 9.5. Sync Graphic Performance Mode with GameRenderer
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setQuality(options.performanceMode ? 'low' : 'high');
    }
  }, [options.performanceMode]);

  // 10. Main 60FPS Game Loop
  useEffect(() => {
    let active = true;

    const loop = (timestamp: number) => {
      if (!active) return;

      const rawDt = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;
      const clampedDt = Math.min(rawDt, 0.1); // Clamp to prevent spiral of death during backgrounding

      const world = worldRef.current;
      const renderer = rendererRef.current;

      if (world && renderer) {
        // Combine keyboard and touch zones
        const leftPressed = keysHeld.current.left || touchesHeld.current.left;
        const rightPressed = keysHeld.current.right || touchesHeld.current.right;

        // Step physics only when PLAYING using fixed timestep accumulator (Fase 2)
        if (gameState === 'PLAYING') {
          // Update continuous procedural sound for dual thrusters
          audio.updateThrusterAudio(world.ship.leftThrusterPower, world.ship.rightThrusterPower);

          accumulatorRef.current += clampedDt;
          let subSteps = 0;
          while (accumulatorRef.current >= FIXED_DT && subSteps < 3) {
            const audioFreq = audio.getFrequencyData(0.24, FIXED_DT);
            const trackCurrentTime = audio.getCurrentTime();
            world.update(FIXED_DT, leftPressed, rightPressed, audioFreq, trackCurrentTime);
            accumulatorRef.current -= FIXED_DT;
            subSteps++;
          }
          if (accumulatorRef.current > FIXED_DT * 2) {
            accumulatorRef.current = 0; // Discard backlog after extreme stalls
          }

          // Use independent mission elapsed timer (not audio.getCurrentTime) so timeout
          // still fires correctly even after the track finishes and isPlaying becomes false.
          missionElapsedRef.current += clampedDt;
          const missionElapsedSec = missionElapsedRef.current;

          // Countdown tick: alternating tic-toc in the final 25 seconds (rising tension)
          const remainingWholeSec = Math.ceil(world.stats.totalDuration - missionElapsedSec);
          if (remainingWholeSec <= 25 && remainingWholeSec > 0 && remainingWholeSec !== countTickLastSecRef.current) {
            countTickLastSecRef.current = remainingWholeSec;
            audio.playCountdownTick();
          }

          // Time's up: the song ended before the ship reached the goal portal → defeat
          if (remainingWholeSec <= 0 && !timeUpRef.current) {
            timeUpRef.current = true;
            // Freeze ship immediately to prevent gravity floor impact collision during timeout transition
            world.ship.isDestroyed = true;
            world.ship.leftThrusterPower = 0;
            world.ship.rightThrusterPower = 0;
            world.ship.vx = 0;
            world.ship.vy = 0;
            audio.silenceAllContinuous();
            audio.playTimeUpSfx();
            setOutOfTime(true);
            // Use independent mission timer for accurate stats (audio.getCurrentTime() returns 0 after track ends)
            const finalStats = { ...world.stats, timeElapsed: missionElapsedRef.current + world.stats.timePenalty, destructionReason: 'TIME_UP' as const };
            setHudStats(finalStats);
            setTimeout(() => {
              audio.playGameOverJingle();
              setGameState('GAMEOVER');
            }, 900);
          }

          // Direct DOM HUD update (Technical Proposal 1: Zero React reconciliation overhead during flight)
          hudHandleRef.current?.update(world.stats, world.ship, world.launchGraceTimer);
        } else {
          accumulatorRef.current = 0;
        }

        // Render Frame
        const renderFreq = audio.getFrequencyData(0.24, clampedDt);
        renderer.render(world, renderFreq, clampedDt, gameState === 'PAUSED');
      }

      animationFrameIdRef.current = requestAnimationFrame(loop);
    };

    lastTimeRef.current = performance.now();
    accumulatorRef.current = 0;
    animationFrameIdRef.current = requestAnimationFrame(loop);

    return () => {
      active = false;
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [gameState]);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-black select-none touch-none overscroll-none"
      style={{ overscrollBehavior: 'none', touchAction: 'none', WebkitUserSelect: 'none' }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
    >
      {/* 60FPS Fullscreen Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block cursor-crosshair"
      />

      {/* HUD during Gameplay (Technical Proposal 1: Direct DOM mutations via ref) */}
      {gameState === 'PLAYING' && worldRef.current && (
        <GameHUD
          ref={hudHandleRef}
          initialStats={worldRef.current.stats}
          initialShip={worldRef.current.ship}
          difficulty={difficulty}
          trackTitle={selectedTrack?.title || 'Sonic Orbit'}
          onPause={handlePause}
          initialLaunchGraceTimer={worldRef.current.launchGraceTimer}
          announcement={activeAnnouncement}
          oasisMode={easterSave.oasisMode}
        />
      )}

      {/* Title & Setup Menu */}
      {gameState === 'MENU' && (
        <TitleMenu
          tracks={filteredTracks}
          selectedTrack={selectedTrack}
          onSelectTrack={(t) => setSelectedTrack(t)}
          difficulty={difficulty}
          onSelectDifficulty={(d) => setDifficulty(d)}
          options={options}
          onOptionsChange={(o) => {
            setOptions(o);
            if (worldRef.current) {
              worldRef.current.setDriftCompensation(o.driftCompensation);
            }
          }}
          onStartMission={handleStartMission}
          onPreviewTrack={handlePreviewTrack}
          previewingTrackId={previewingTrackId}
          loadingTrackId={loadingTrackId}
          isStartingMission={isStartingMission}
          onAddLocalTracks={handleAddLocalTracks}
          onDeleteLocalTrack={handleDeleteLocalTrack}
          oasisMode={easterSave.oasisMode}
          onEasterSaveChange={setEasterSaveState}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'PAUSED' && (
        <PauseModal
          onResume={handleResume}
          onRestart={handleRestart}
          onExitToMenu={handleExitToMenu}
          options={options}
          onOptionsChange={(o) => {
            setOptions(o);
            if (worldRef.current) {
              worldRef.current.setDriftCompensation(o.driftCompensation);
            }
          }}
        />
      )}

      {/* End Game Modal (Victory / Game Over) */}
      {(gameState === 'VICTORY' || gameState === 'GAMEOVER') && (
        <EndGameModal
          isVictory={gameState === 'VICTORY'}
          outOfTime={outOfTime}
          stats={hudStats}
          difficulty={difficulty}
          trackTitle={selectedTrack?.title || 'Faixa Musical'}
          oasisMode={easterSave.oasisMode}
          onRestart={handleRestart}
          onExitToMenu={handleExitToMenu}
        />
      )}
    </div>
  );
}
