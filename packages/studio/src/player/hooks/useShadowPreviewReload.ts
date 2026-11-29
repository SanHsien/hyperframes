// Loads a full-reload edit in a hidden shadow iframe and promotes it once painted,
// so the live iframe never shows a blank frame.

import { useCallback, useRef, useState, type RefObject } from "react";
import { useMountEffect } from "../../hooks/useMountEffect";
import {
  afterStudioManualEditGestures,
  isStudioManualEditGestureLiveIn,
  studioManualEditSavesIn,
} from "../../components/editor/manualEditsDom";
import { refusedPreviewStatus } from "@hyperframes/core/studio-preview-mark";
import { logReload } from "../../utils/reloadDebug";
import {
  useTimelineSyncCallbacks,
  planShadowReload,
  planShadowPromotion,
  planShadowDiscard,
  type PreviewIframeSlot,
  type UseTimelineSyncCallbacksParams,
} from "./useTimelineSyncCallbacks";
import type { IframeWindow, PlaybackAdapter } from "../lib/playbackTypes";
import { setPreviewReloading } from "../previewReloading";
import { announcePreviewPromoted } from "../sceneSwap";
import { afterStudioPendingEdits, isStudioEditSaving } from "../../utils/studioPendingEdits";
import { usePlayerStore } from "../store/playerStore";

// One wait budget for a shadow: the player's 8s asset cap plus its 0.42s loader fade
// leaves about 6.5s for the document load and runtime boot. Nothing shorter may fail the swap.
// Spent only while frames are drawn (readiness needs them); a hidden tab or a covered Linux window draws none.
export const SHADOW_READY_TIMEOUT_MS = 15_000;
// A busy machine can need more than one budget; the shadow keeps loading for this many before it is dropped.
export const SHADOW_READY_BUDGETS = 3;

function restoreSeekPainted(iframe: HTMLIFrameElement | null): Promise<void> | undefined {
  const win = iframe?.contentWindow as IframeWindow | null | undefined;
  return win?.__hfWaitForSeekCompletion?.().catch(() => {});
}

function shadowPlayerReachable(iframe: HTMLIFrameElement | null): boolean {
  try {
    return Boolean((iframe?.contentWindow as IframeWindow | null | undefined)?.__player);
  } catch {
    return false;
  }
}

function isDocumentHidden(): boolean {
  return typeof document !== "undefined" && document.visibilityState === "hidden";
}

interface ShadowReadyBudget {
  gen: number;
  spent: number;
  detached: boolean;
  onTimeout: () => void;
}

function useShadowReadyBudget(
  iframeRef: RefObject<HTMLIFrameElement | null>,
  generationRef: RefObject<number>,
) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const budgetRef = useRef<ShadowReadyBudget | null>(null);

  const stopBudget = useCallback(() => {
    clearTimeout(timerRef.current);
    budgetRef.current = null;
  }, []);

  const armTimer = useCallback(
    function arm(budget: ShadowReadyBudget) {
      clearTimeout(timerRef.current);
      if (isDocumentHidden() || budget.detached) return;
      let drew = false;
      let starved = false;
      const { gen } = budget;
      requestAnimationFrame(() => {
        if (!starved) drew = true;
        else if (budgetRef.current === budget) arm(budget);
      });
      timerRef.current = setTimeout(() => {
        if (budgetRef.current !== budget || gen !== generationRef.current) return;
        if (!drew) {
          starved = true;
          logReload("shadow-starved", { gen });
          return;
        }
        const frame = iframeRef.current;
        if (frame && !frame.isConnected) {
          budget.detached = true;
          logReload("shadow-detached", { gen });
          return;
        }
        budget.spent += 1;
        if (budget.spent < SHADOW_READY_BUDGETS) {
          logReload("shadow-slow", { budgetsSpent: budget.spent });
          arm(budget);
          return;
        }
        budget.onTimeout();
      }, SHADOW_READY_TIMEOUT_MS);
    },
    [iframeRef, generationRef],
  );

  const startBudget = useCallback(
    (gen: number, onTimeout: () => void) => {
      const budget = { gen, spent: 0, detached: false, onTimeout };
      budgetRef.current = budget;
      armTimer(budget);
    },
    [armTimer],
  );

  const setShadowIframeNode = useCallback(
    (node: HTMLIFrameElement | null) => {
      iframeRef.current = node;
      const budget = budgetRef.current;
      if (!node || !budget?.detached || budget.gen !== generationRef.current) return;
      budget.detached = false;
      budget.spent = 0;
      logReload("shadow-reattached", { gen: budget.gen });
      armTimer(budget);
    },
    [armTimer, iframeRef, generationRef],
  );

  const onVisibilityChange = useCallback(() => {
    if (isDocumentHidden()) {
      clearTimeout(timerRef.current);
      return;
    }
    const budget = budgetRef.current;
    if (budget?.gen === generationRef.current) armTimer(budget);
  }, [armTimer, generationRef]);

  return { startBudget, stopBudget, setShadowIframeNode, onVisibilityChange };
}

type UseShadowPreviewReloadParams = Omit<
  UseTimelineSyncCallbacksParams,
  | "probeIntervalRef"
  | "onAdapterReady"
  | "getAdapter"
  | "isCurrent"
  | "onLoadGiveUp"
  | "hostOwnsDeadline"
> & {
  getAdapter: (overrideIframe?: HTMLIFrameElement | null) => PlaybackAdapter | null;
  /** Runs right after a shadow becomes the live iframe (iframeRef already points at it). */
  onPromoted?: () => void;
  /** A shadow that never became ready was dropped; the live preview is unchanged. */
  onReloadFailed?: (message: string) => void;
  /** Puts the promoted document at the live frame's time, playing if the live frame was. */
  handOverPlayback: (time: number, playing: boolean) => void;
};

export function useShadowPreviewReload({
  iframeRef,
  getAdapter,
  pendingSeekRef,
  isRefreshingRef,
  syncTimelineElements,
  setDuration,
  setCurrentTime,
  requestTimelineReady,
  setIsPlaying,
  attachIframeShortcutListeners,
  applyPreviewAudioState,
  onPromoted,
  onReloadFailed,
  handOverPlayback,
}: UseShadowPreviewReloadParams) {
  const shadowIframeRef = useRef<HTMLIFrameElement | null>(null);
  const shadowProbeIntervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  // Invalidation counter, separate from the live slot's key: bumping it never remounts the live Player.
  const shadowGenRef = useRef(0);
  const pendingCommitRef = useRef<{ gen: number; commit: () => void } | null>(null);
  const visuallyReadyGenRef = useRef<number | null>(null);
  const onPromotedRef = useRef(onPromoted);
  onPromotedRef.current = onPromoted;
  const onReloadFailedRef = useRef(onReloadFailed);
  onReloadFailedRef.current = onReloadFailed;
  const handOverPlaybackRef = useRef(handOverPlayback);
  handOverPlaybackRef.current = handOverPlayback;
  const { startBudget, stopBudget, setShadowIframeNode, onVisibilityChange } = useShadowReadyBudget(
    shadowIframeRef,
    shadowGenRef,
  );
  const cancelPendingLoadRef = useRef<() => void>(() => {});
  const stopHoldRef = useRef<() => void>(() => {});
  const shadowUrlRef = useRef("");
  const savesAtRequestRef = useRef(0);
  const beginShadowReloadRef = useRef<(url: string) => void>(() => {});
  const promoteWhenReadyRef = useRef<(gen: number) => void>(() => {});
  const [previewSlots, setPreviewSlots] = useState<PreviewIframeSlot[]>([{ gen: 0, role: "live" }]);

  const stopPendingShadow = useCallback(() => {
    stopBudget();
    cancelPendingLoadRef.current();
    stopHoldRef.current();
    pendingCommitRef.current = null;
    visuallyReadyGenRef.current = null;
  }, [stopBudget]);

  const failShadow = useCallback(
    (gen: number, cause: string) => {
      if (gen !== shadowGenRef.current) return;
      const waitingFor = !shadowPlayerReachable(shadowIframeRef.current)
        ? "the page and its runtime to load"
        : pendingCommitRef.current?.gen !== gen
          ? "its timeline to be ready"
          : "its loaders to clear";
      shadowGenRef.current += 1;
      stopPendingShadow();
      shadowIframeRef.current = null;
      isRefreshingRef.current = false;
      pendingSeekRef.current = null;
      setPreviewSlots(planShadowDiscard);
      setPreviewReloading(false);
      const message = `The preview did not reload (${cause}). It was still waiting for ${waitingFor}. The previous preview is still showing.`;
      logReload("shadow-failed", { cause, waitingFor });
      const refused = refusedPreviewStatus(cause);
      const pageMissingNow = refused !== null && refused < 500;
      (pageMissingNow ? console.warn : console.error)(`[studio] ${message}`);
      onReloadFailedRef.current?.(message);
    },
    [stopPendingShadow, isRefreshingRef, pendingSeekRef],
  );

  const gestureSavesOnScreen = useCallback(() => {
    const liveDoc = iframeRef.current?.contentDocument;
    return liveDoc ? studioManualEditSavesIn(liveDoc) : 0;
  }, [iframeRef]);

  const waitThenRetry = useCallback(
    (gen: number, why: string, wait: (retry: () => void) => () => void) => {
      stopBudget();
      stopHoldRef.current();
      logReload("shadow-held", { gen, why });
      stopHoldRef.current = wait(() => {
        logReload("shadow-hold-ended", { gen, why });
        promoteWhenReadyRef.current(gen);
      });
      return true;
    },
    [stopBudget],
  );

  // Nothing replaces the preview under a gesture, and a shadow requested before a gesture's save
  // shows the file before it: once that save has landed, a fresh one loads instead.
  const heldOrStale = useCallback(
    (gen: number) => {
      const liveDoc = iframeRef.current?.contentDocument;
      if (liveDoc && isStudioManualEditGestureLiveIn(liveDoc))
        return waitThenRetry(gen, "gesture", (retry) =>
          afterStudioManualEditGestures(liveDoc, retry),
        );
      if (gestureSavesOnScreen() === savesAtRequestRef.current) return false;
      if (isStudioEditSaving()) return waitThenRetry(gen, "save", afterStudioPendingEdits);
      logReload("shadow-reloaded-after-gesture-save", { gen });
      const url = new URL(shadowUrlRef.current, window.location.origin);
      url.searchParams.set("_t", String(Date.now()));
      beginShadowReloadRef.current(url.toString());
      return true;
    },
    [iframeRef, gestureSavesOnScreen, waitThenRetry],
  );

  const shadowReadyToPromote = useCallback((gen: number) => {
    const shadow = shadowIframeRef.current;
    const pending = pendingCommitRef.current;
    const ready = pending?.gen === gen && visuallyReadyGenRef.current === gen;
    return shadow && pending && ready && gen === shadowGenRef.current ? { shadow, pending } : null;
  }, []);

  const promoteWhenReady = useCallback(
    (gen: number) => {
      const promotable = shadowReadyToPromote(gen);
      if (!promotable || heldOrStale(gen)) return;
      const { shadow, pending } = promotable;
      stopPendingShadow();
      // The live frame kept playing, stopped at the end or was seeked while the shadow loaded.
      const live = getAdapter();
      const liveTime = live?.getTime();
      const playing = usePlayerStore.getState().isPlaying;
      live?.pause();
      // The store takes the new document's timeline only now that it is the one on screen, and reads it there.
      const retired = iframeRef.current;
      iframeRef.current = shadow;
      pending.commit();
      shadowIframeRef.current = null;
      attachIframeShortcutListeners();
      applyPreviewAudioState();
      setPreviewSlots((prev) => planShadowPromotion(prev, gen));
      if (liveTime != null) handOverPlaybackRef.current(liveTime, playing);
      announcePreviewPromoted({ retired, live: shadow });
      onPromotedRef.current?.();
      setPreviewReloading(false);
    },
    [
      stopPendingShadow,
      shadowReadyToPromote,
      heldOrStale,
      getAdapter,
      iframeRef,
      attachIframeShortcutListeners,
      applyPreviewAudioState,
    ],
  );
  promoteWhenReadyRef.current = promoteWhenReady;

  const getShadowAdapter = useCallback(() => getAdapter(shadowIframeRef.current), [getAdapter]);
  const isCurrentShadow = useCallback((gen?: number) => gen === shadowGenRef.current, []);
  const previewGeneration = useCallback(() => shadowGenRef.current, []);
  const markAdapterReady = useCallback(
    (iframe: HTMLIFrameElement | null, gen: number | undefined, commit: () => void) => {
      if (gen == null || gen !== shadowGenRef.current) return;
      const register = () => {
        if (gen !== shadowGenRef.current) return;
        pendingCommitRef.current = { gen, commit };
        promoteWhenReady(gen);
      };
      const painted = restoreSeekPainted(iframe);
      if (painted) void painted.then(register);
      else register();
    },
    [promoteWhenReady],
  );

  const { onIframeLoad: onShadowIframeLoad, cancelPendingLoad } = useTimelineSyncCallbacks({
    iframeRef: shadowIframeRef,
    probeIntervalRef: shadowProbeIntervalRef,
    pendingSeekRef,
    isRefreshingRef,
    getAdapter: getShadowAdapter,
    syncTimelineElements,
    setDuration,
    setCurrentTime,
    requestTimelineReady,
    setIsPlaying,
    // A hidden shadow gets neither: shortcuts and audio state apply once it is promoted.
    attachIframeShortcutListeners: () => {},
    applyPreviewAudioState: () => {},
    onAdapterReady: markAdapterReady,
    isCurrent: isCurrentShadow,
    hostOwnsDeadline: true,
  });
  cancelPendingLoadRef.current = cancelPendingLoad;

  // The Player reports whether loaders (shader transition, assets) are cleared right now.
  const onShadowReadyChange = useCallback(
    (gen: number, ready: boolean) => {
      if (gen !== shadowGenRef.current) return;
      visuallyReadyGenRef.current = ready ? gen : null;
      if (ready) promoteWhenReady(gen);
    },
    [promoteWhenReady],
  );

  const beginShadowReload = useCallback(
    (url: string) => {
      shadowGenRef.current += 1;
      const gen = shadowGenRef.current;
      stopPendingShadow();
      shadowUrlRef.current = url;
      savesAtRequestRef.current = gestureSavesOnScreen();
      startBudget(gen, () => failShadow(gen, "it took too long to load"));
      setPreviewSlots((prev) => planShadowReload(prev, gen, url));
      // Thumbnails of the edit wait for the new preview instead of competing with it.
      setPreviewReloading(true);
    },
    [stopPendingShadow, startBudget, failShadow, gestureSavesOnScreen],
  );
  beginShadowReloadRef.current = beginShadowReload;

  // Composition switch (not an edit reload): drop any in-flight shadow.
  const resetPreviewSlots = useCallback(() => {
    shadowGenRef.current += 1;
    stopPendingShadow();
    shadowIframeRef.current = null;
    isRefreshingRef.current = false;
    pendingSeekRef.current = null;
    usePlayerStore.getState().setTimelineReady(false);
    setPreviewSlots(planShadowDiscard);
    setPreviewReloading(false);
  }, [stopPendingShadow, isRefreshingRef, pendingSeekRef]);

  // Hiding the tab pauses the budget; showing it again restarts the full budget for a pending shadow.
  useMountEffect(() => {
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopPendingShadow();
      setPreviewReloading(false);
    };
  });

  return {
    previewSlots,
    onShadowIframeLoad,
    onShadowReadyChange,
    onShadowError: failShadow,
    setShadowIframeNode,
    beginShadowReload,
    resetPreviewSlots,
    previewGeneration,
  };
}
