import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CabinEntranceCutscene } from './components/CabinEntranceCutscene';
import { CreditsModal } from './components/CreditsModal';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { DialogueBox } from './components/DialogueBox';
import { EndingOverlay } from './components/EndingOverlay';
import { GiftRevealOverlay } from './components/GiftRevealOverlay';
import { GiftTreeStage } from './components/GiftTreeStage';
import { LetterOverlay } from './components/LetterOverlay';
import { MainMenu } from './components/MainMenu';
import { MyGiftsRoom } from './components/MyGiftsRoom';
import { NameInputOverlay } from './components/NameInputOverlay';
import { OptionsModal } from './components/OptionsModal';
import { SendGiftFlow } from './components/SendGiftFlow';
import { SkipCue } from './components/SkipCue';
import { StageCanvas } from './components/StageCanvas';
import { useAudio } from './hooks/useAudio';
import { useAuth } from './hooks/useAuth';
import { usePreferences } from './hooks/usePreferences';
import type { SceneManager } from './scenes/SceneManager';
import { claimProfileWithInvite, markGiftOpened, verifyRecipient } from './services/recipientApi';
import {
  AMBIGUOUS_NAME_LINES,
  ARRIVAL_LINE,
  buildFarewellLines,
  buildGenericRecipient,
  buildPersonalizedLines,
  SANTA_INTRO_LINES,
  SEND_GIFT_FAREWELL_LINES,
  SEND_GIFT_INTRO_LINES,
  UNKNOWN_VISITOR_LINES,
  VERIFY_IDENTITY_LINE,
} from './systems/narrativeMachine';
import type { CabinJourneyMode, DialogueLine, NarrativeState } from './types/narrative';
import type { PublicRecipientPayload, SocialGift } from './types/recipient';

const AdminApp = React.lazy(() => import('./admin/AdminApp'));

function WrapUpExperience() {
  const { preferences, updatePreference, applySyncedPreferences } = usePreferences();
  const { auth, refreshAuth, signOut } = useAuth(applySyncedPreferences);
  const { audio } = useAudio(preferences);
  const sceneRef = useRef<SceneManager | null>(null);

  const [state, setState] = useState<NarrativeState>('MAIN_MENU');
  const [journeyMode, setJourneyMode] = useState<CabinJourneyMode>('receive');
  const [menuExiting, setMenuExiting] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingClaimAfterAuth, setPendingClaimAfterAuth] = useState(false);
  const [mutedQuick, setMutedQuick] = useState(false);
  const [claimToast, setClaimToast] = useState<string | null>(null);
  const [isDialogueTyping, setIsDialogueTyping] = useState(false);

  const [dialogueQueue, setDialogueQueue] = useState<DialogueLine[]>([]);
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [dialoguePurpose, setDialoguePurpose] = useState<
    'intro' | 'send_intro' | 'send_farewell' | 'arrival' | 'unknown' | 'ambiguous' | 'verify' | 'personalized' | 'farewell' | null
  >(null);
  const [cutsceneReplayKey, setCutsceneReplayKey] = useState(0);
  const [isReplayingCutscene, setIsReplayingCutscene] = useState(false);

  const [recipient, setRecipient] = useState<PublicRecipientPayload | null>(null);
  const [activeGift, setActiveGift] = useState<SocialGift | null>(null);
  const [cameFromMyGifts, setCameFromMyGifts] = useState(false);
  const [enteredName, setEnteredName] = useState('');
  const [verifyMeta, setVerifyMeta] = useState<{ displayName: string; isClaimed: boolean; hasPin: boolean } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [unknownAttempts, setUnknownAttempts] = useState(0);

  const urlParams = new URLSearchParams(window.location.search);
  const inviteTokenRef = useRef(urlParams.get('invite') || '');
  const currentLine = dialogueQueue[dialogueIdx] ?? null;

  useEffect(() => {
    if (currentLine?.expression) {
      sceneRef.current?.setSantaExpression(currentLine.expression);
    }
    if (currentLine?.sfx) {
      audio.playSfx(currentLine.sfx);
    }
  }, [currentLine, audio]);

  const handleStageReady = useCallback((manager: SceneManager) => {
    sceneRef.current = manager;
  }, []);

  const showToast = useCallback((msg: string) => {
    setClaimToast(msg);
    window.setTimeout(() => setClaimToast((t) => (t === msg ? null : t)), 3600);
  }, []);

  const launchCabinDialogue = useCallback((mode: CabinJourneyMode) => {
    setState('CABIN_INTERIOR');
    window.setTimeout(() => {
      if (mode === 'send') {
        setDialogueQueue(SEND_GIFT_INTRO_LINES);
        setDialogueIdx(0);
        setDialoguePurpose('send_intro');
        setState('SEND_GIFT_INTRO');
      } else {
        setDialogueQueue(SANTA_INTRO_LINES);
        setDialogueIdx(0);
        setDialoguePurpose('intro');
        setState('SANTA_DIALOGUE');
      }
    }, 520);
  }, []);

  const beginArrivalSequence = useCallback(
    (mode: CabinJourneyMode) => {
      setState('CABIN_ARRIVAL');
      sceneRef.current?.playArrival({
        onKnock: () => {
          audio.duckMusic(0.12, 420);
          audio.playSfx('door_knock');
        },
        onDialogueTrigger: () => {
          setDialogueQueue([ARRIVAL_LINE]);
          setDialogueIdx(0);
          setDialoguePurpose('arrival');
        },
        onDoorOpen: () => {
          audio.playSfx('door_open');
          setDialogueQueue([]);
          setDialoguePurpose(null);
        },
        onEnterStart: () => {
          if (preferences.skipCinematics) {
            setState('CABIN_INTERIOR');
          }
        },
        onEntered: () => {
          if (preferences.skipCinematics) {
            audio.playIndoor(1600);
            void sceneRef.current?.transitionToCabinImmediate().then(() => {
              launchCabinDialogue(mode);
            });
            return;
          }
          // Launch the handcrafted 6-panel comic-book entrance cutscene!
          setIsReplayingCutscene(false);
          setCutsceneReplayKey((k) => k + 1);
          setState('DOOR_OPENING');
        },
      });
    },
    [audio, preferences.skipCinematics, launchCabinDialogue],
  );

  const handleCutsceneFinished = useCallback(() => {
    audio.playIndoor(1400);
    if (isReplayingCutscene) {
      setIsReplayingCutscene(false);
      void sceneRef.current?.transitionToCabinImmediate().then(() => {
        setState(recipient ? 'ENDING' : 'MAIN_MENU');
        if (!recipient) audio.playOutdoor(1200);
      });
      return;
    }
    void sceneRef.current?.transitionToCabinImmediate().then(() => {
      launchCabinDialogue(journeyMode);
    });
  }, [audio, isReplayingCutscene, recipient, launchCabinDialogue, journeyMode]);

  const handleReplayCutscene = useCallback(() => {
    setOptionsOpen(false);
    setIsReplayingCutscene(true);
    setCutsceneReplayKey((k) => k + 1);
    audio.playOutdoor(900);
    setState('DOOR_OPENING');
  }, [audio]);

  const startJourney = (mode: CabinJourneyMode) => {
    audio.unlock();
    audio.playSfx('menu_select');
    audio.playOutdoor(1600);
    setJourneyMode(mode);
    setMenuExiting(true);

    window.setTimeout(() => {
      setMenuExiting(false);
      setState('WALKING');
      sceneRef.current?.playWalk({
        skipImmediate: preferences.skipCinematics,
        onFootstep: () => audio.playSfx('footstep_snow'),
        onComplete: () => beginArrivalSequence(mode),
      });
    }, 600);
  };

  const handleReturnToMenu = () => {
    audio.playOutdoor(1200);
    sceneRef.current?.resetToMenu();
    setDialogueQueue([]);
    setDialoguePurpose(null);
    setRecipient(null);
    setActiveGift(null);
    setVerifyMeta(null);
    setVerifyError(null);
    setUnknownAttempts(0);
    setEnteredName('');
    setCameFromMyGifts(false);
    setState('MAIN_MENU');
  };

  const proceedWithRecipient = useCallback((payload: PublicRecipientPayload) => {
    setRecipient(payload);
    setVerifyMeta(null);
    setVerifyError(null);
    setDialogueQueue(buildPersonalizedLines(payload));
    setDialogueIdx(0);
    setDialoguePurpose('personalized');
    setState('PERSONALIZED_DIALOGUE');
  }, []);

  const performClaim = useCallback(
    async (tok: string) => {
      const res = await claimProfileWithInvite(tok);
      if (res.ok) {
        await refreshAuth();
        setRecipient((prev) => (prev ? { ...prev, isClaimed: true, canClaimProfile: false } : prev));
        showToast(`Profile claimed for ${res.displayName}! Your gifts are now synced across devices.`);
      } else {
        showToast(res.error ?? 'Could not claim profile.');
      }
    },
    [refreshAuth, showToast],
  );

  const handleAdvanceDialogue = () => {
    if (dialogueIdx < dialogueQueue.length - 1) {
      setDialogueIdx((i) => i + 1);
      return;
    }
    const finished = dialoguePurpose;
    setDialogueQueue([]);
    setDialoguePurpose(null);

    if (finished === 'intro') {
      if (inviteTokenRef.current) {
        setState('RECIPIENT_VERIFICATION');
        void verifyRecipient({ inviteToken: inviteTokenRef.current }).then((res) => {
          if (res.found && !('ambiguous' in res) && !res.requiresVerification) {
            proceedWithRecipient(res.recipient);
          } else {
            setState('NAME_INPUT');
          }
        });
      } else if (auth.authenticated) {
        setState('RECIPIENT_VERIFICATION');
        void verifyRecipient({ mode: 'self' }).then((res) => {
          if (res.found && !('ambiguous' in res) && !res.requiresVerification) {
            proceedWithRecipient(res.recipient);
          } else {
            setState('NAME_INPUT');
          }
        });
      } else {
        setState('NAME_INPUT');
      }
    } else if (finished === 'send_intro') {
      setState('SEND_GIFT_FLOW');
    } else if (finished === 'send_farewell') {
      handleReturnToMenu();
    } else if (finished === 'unknown' || finished === 'ambiguous' || finished === 'verify') {
      setState('NAME_INPUT');
    } else if (finished === 'personalized') {
      audio.playSfx('magic_chime');
      setState('GIFT_TREE');
    } else if (finished === 'farewell') {
      audio.playOutdoor(2200);
      void sceneRef.current?.transitionToEnding().then(() => setState('ENDING'));
    }
  };

  const handleNameSubmit = async (name: string) => {
    setEnteredName(name);
    setVerifying(true);
    setVerifyError(null);
    setState('RECIPIENT_VERIFICATION');

    const res = await verifyRecipient({ name });
    setVerifying(false);

    if (res.found && 'ambiguous' in res) {
      setDialogueQueue(AMBIGUOUS_NAME_LINES);
      setDialogueIdx(0);
      setDialoguePurpose('ambiguous');
      setVerifyMeta({ displayName: name, isClaimed: false, hasPin: false });
      setState('NAME_INPUT');
      return;
    }

    if (res.found && res.requiresVerification) {
      setVerifyMeta({ displayName: res.displayName, isClaimed: res.isClaimed, hasPin: res.hasPin });
      setDialogueQueue([VERIFY_IDENTITY_LINE(res.displayName, res.isClaimed)]);
      setDialogueIdx(0);
      setDialoguePurpose('verify');
      setState('NAME_INPUT');
      return;
    }

    if (res.found && !res.requiresVerification) {
      proceedWithRecipient(res.recipient);
      return;
    }

    if (res.rateLimited) {
      setVerifyError(res.message ?? 'Please pause a moment before trying again.');
      setState('NAME_INPUT');
      return;
    }

    setUnknownAttempts((c) => c + 1);
    setDialogueQueue(UNKNOWN_VISITOR_LINES);
    setDialogueIdx(0);
    setDialoguePurpose('unknown');
    setState('NAME_INPUT');
  };

  const handleVerifyWithInviteCode = async (rawCode: string) => {
    const token = rawCode.includes('invite=') ? new URLSearchParams(rawCode.split('?')[1]).get('invite') || rawCode : rawCode;
    setVerifying(true);
    setVerifyError(null);
    const res = await verifyRecipient({ inviteToken: token });
    setVerifying(false);
    if (res.found && !('ambiguous' in res) && !res.requiresVerification) {
      inviteTokenRef.current = token;
      proceedWithRecipient(res.recipient);
    } else {
      setVerifyError("That invitation code didn't match any parcel on the shelf.");
    }
  };

  const handleVerifyWithPin = async (pin: string) => {
    setVerifying(true);
    setVerifyError(null);
    const res = await verifyRecipient({ name: enteredName, pin });
    setVerifying(false);
    if (res.found && !('ambiguous' in res) && !res.requiresVerification) {
      proceedWithRecipient(res.recipient);
    } else if (res.found && !('ambiguous' in res) && res.requiresVerification && res.pinError) {
      // Allow pasting an invite link/code inside the same input box too
      if (pin.length > 16) {
        await handleVerifyWithInviteCode(pin);
        return;
      }
      setVerifyError("That passcode didn't unlock the parcel.");
    } else {
      await handleVerifyWithInviteCode(pin);
    }
  };

  const handleMarkOpened = (gift: SocialGift, unboxedFigureId?: string) => {
    if (!recipient || recipient.isGenericFallback) return;
    void markGiftOpened(gift.id, recipient.id, recipient.accessToken, unboxedFigureId);
    const now = gift.openedAt ?? new Date().toISOString();
    const patchGift = (g: SocialGift): SocialGift => {
      if (g.id !== gift.id) return g;
      return {
        ...g,
        status: 'opened',
        openedAt: now,
        payload:
          unboxedFigureId && !g.payload.unboxedFigureId
            ? { ...g.payload, unboxedFigureId }
            : g.payload,
      };
    };
    setRecipient((prev) => (prev ? { ...prev, gifts: prev.gifts.map(patchGift) } : prev));
    setActiveGift((prev) => (prev ? patchGift(prev) : prev));
  };

  const isInComicCutscene =
    state === 'DOOR_OPENING' ||
    state === 'PEEKING_INSIDE' ||
    state === 'SANTA_REVEAL' ||
    state === 'SANTA_NOTICES_PLAYER' ||
    state === 'PLAYER_INVITED_INSIDE';

  const showCinematicBars =
    state === 'WALKING' ||
    state === 'CABIN_ARRIVAL' ||
    state === 'CABIN_INTERIOR' ||
    state === 'SANTA_DIALOGUE' ||
    state === 'SEND_GIFT_INTRO' ||
    state === 'PERSONALIZED_DIALOGUE';

  const showDialogueBox =
    currentLine !== null &&
    !isInComicCutscene &&
    (state === 'CABIN_ARRIVAL' ||
      state === 'SANTA_DIALOGUE' ||
      state === 'SEND_GIFT_INTRO' ||
      state === 'PERSONALIZED_DIALOGUE' ||
      (state === 'NAME_INPUT' && (dialoguePurpose === 'unknown' || dialoguePurpose === 'ambiguous' || dialoguePurpose === 'verify')));

  const showCutscenePortrait =
    showDialogueBox &&
    state !== 'CABIN_ARRIVAL' &&
    currentLine?.speaker === 'Santa';

  const activeShot: 'wide' | 'closeup' | 'ledger' =
    showCutscenePortrait
      ? currentLine?.expression === 'checking_list' || currentLine?.expression === 'searching'
        ? 'ledger'
        : 'closeup'
      : 'wide';

  useEffect(() => {
    sceneRef.current?.setCabinShot(activeShot);
  }, [activeShot]);

  return (
    <div className={`wrapup-root ${showCinematicBars ? 'cinematic-active' : ''}`}>
      <StageCanvas reducedMotion={preferences.reducedMotion} onReady={handleStageReady} />
      <div className="wrapup-vignette" aria-hidden="true" />
      <div className="cinematic-bar top" aria-hidden="true" />
      <div className="cinematic-bar bottom" aria-hidden="true" />

      {/* Top-right subtle pixel corner controls */}
      <div className="corner-hud">
        <button
          type="button"
          className={`corner-hud-btn ${auth.authenticated ? 'signed-in' : ''}`}
          onClick={() => {
            if (auth.authenticated) {
              if (window.confirm(`Signed in as ${auth.profile?.displayName ?? auth.email}. Sign out?`)) {
                void signOut();
              }
            } else {
              setAuthModalOpen(true);
            }
          }}
        >
          {auth.authenticated ? `✦ ${auth.profile?.displayName ?? 'Signed in'}` : 'Sign in'}
        </button>

        <button
          type="button"
          className="corner-hud-btn"
          onClick={() => {
            audio.unlock();
            const next = !mutedQuick;
            setMutedQuick(next);
            updatePreference('masterVolume', next ? 0 : 0.78);
          }}
          aria-label={mutedQuick ? 'Unmute audio' : 'Mute audio'}
        >
          {mutedQuick || preferences.masterVolume === 0 ? 'Sound off' : 'Sound on'}
        </button>
      </div>

      <div className="wrapup-ui-layer">
        {state === 'MAIN_MENU' && (
          <MainMenu
            exiting={menuExiting}
            hasPrivateInvite={Boolean(inviteTokenRef.current)}
            onStart={() => startJourney('receive')}
            onSendGift={() => startJourney('send')}
            onMyGifts={() => {
              audio.unlock();
              audio.playSfx('menu_select');
              setState('MY_GIFTS');
            }}
            onOptions={() => {
              audio.unlock();
              audio.playSfx('menu_select');
              setOptionsOpen(true);
            }}
            onCredits={() => {
              audio.unlock();
              audio.playSfx('menu_select');
              setCreditsOpen(true);
            }}
            onHoverItem={() => audio.playSfx('menu_hover')}
          />
        )}

        {state === 'WALKING' && (
          <SkipCue
            onSkip={() => sceneRef.current?.skipWalk(() => beginArrivalSequence(journeyMode))}
          />
        )}

        {isInComicCutscene && (
          <CabinEntranceCutscene
            key={cutsceneReplayKey}
            reducedMotion={preferences.reducedMotion}
            textSpeed={preferences.textSpeed}
            onStageChange={setState}
            onSfx={(name) => audio.playSfx(name)}
            onAudioCrossfadeToCabin={() => audio.playIndoor(1900)}
            onAudioDuck={(ratio, fadeMs) => audio.duckMusic(ratio, fadeMs)}
            onComplete={handleCutsceneFinished}
            onSkip={handleCutsceneFinished}
          />
        )}

        {showCutscenePortrait && (
          <CutsceneOverlay
            expression={currentLine?.expression ?? 'warm'}
            shot={activeShot}
            isSpeaking={isDialogueTyping}
            reducedMotion={preferences.reducedMotion}
          />
        )}

        {showDialogueBox && currentLine && (
          <DialogueBox
            line={currentLine}
            textSpeed={preferences.textSpeed}
            placement={state === 'CABIN_ARRIVAL' ? 'outdoor-door' : 'cutscene'}
            onBlip={() => audio.playSfx('dialogue_blip')}
            onTypingChange={setIsDialogueTyping}
            onAdvance={handleAdvanceDialogue}
            interactive={state !== 'CABIN_ARRIVAL'}
            showContinueHint={state !== 'CABIN_ARRIVAL'}
          />
        )}

        {(state === 'NAME_INPUT' || state === 'RECIPIENT_VERIFICATION') && !showDialogueBox && (
          <NameInputOverlay
            mode={verifyMeta ? 'verify' : 'name'}
            pendingDisplayName={verifyMeta?.displayName}
            isClaimed={verifyMeta?.isClaimed}
            hasPin={verifyMeta?.hasPin}
            initialValue={enteredName}
            submitting={verifying}
            errorMessage={verifyError}
            unknownAttempts={unknownAttempts}
            onSubmitName={handleNameSubmit}
            onSubmitInviteCode={handleVerifyWithInviteCode}
            onSubmitPin={handleVerifyWithPin}
            onOpenAuth={() => setAuthModalOpen(true)}
            onContinueAsGuest={(name) => proceedWithRecipient(buildGenericRecipient(name))}
            onBackToName={() => {
              setVerifyMeta(null);
              setVerifyError(null);
            }}
          />
        )}

        {state === 'GIFT_TREE' && recipient && (
          <GiftTreeStage
            recipient={recipient}
            isAuthenticated={auth.authenticated}
            onSelectGift={(gift) => {
              audio.playSfx('magic_chime');
              setCameFromMyGifts(false);
              setActiveGift(gift);
              setState('GIFT_REVEAL');
            }}
            onClaimProfile={() => {
              if (!recipient.inviteToken) return;
              if (auth.authenticated) {
                void performClaim(recipient.inviteToken);
              } else {
                setPendingClaimAfterAuth(true);
                setAuthModalOpen(true);
              }
            }}
            onOpenSendGift={() => {
              setDialogueQueue(SEND_GIFT_INTRO_LINES);
              setDialogueIdx(0);
              setDialoguePurpose('send_intro');
              setState('SEND_GIFT_INTRO');
            }}
            onFinishEvening={() => {
              setDialogueQueue(buildFarewellLines());
              setDialogueIdx(0);
              setDialoguePurpose('farewell');
              setState('PERSONALIZED_DIALOGUE');
            }}
          />
        )}

        {state === 'GIFT_REVEAL' && activeGift && (
          <GiftRevealOverlay
            gift={activeGift}
            recipientDisplayName={recipient?.displayName ?? auth.profile?.displayName ?? 'Friend'}
            reducedMotion={preferences.reducedMotion}
            onUnwrapSound={() => audio.playSfx('gift_unwrap')}
            onChimeSound={() => audio.playSfx('magic_chime')}
            onPaperSound={() => audio.playSfx('paper_rustle')}
            onFirstOpened={() => handleMarkOpened(activeGift)}
            onBlindBoxUnboxed={(figureId) => handleMarkOpened(activeGift, figureId)}
            onBackToTree={() => setState(cameFromMyGifts ? 'MY_GIFTS' : 'GIFT_TREE')}
            onReadMessage={recipient && !cameFromMyGifts ? () => setState('LETTER') : undefined}
          />
        )}

        {state === 'LETTER' && recipient && (
          <LetterOverlay
            letter={recipient.letter}
            onRevisitGift={() => setState('GIFT_TREE')}
            onContinue={() => {
              audio.playSfx('paper_rustle');
              setDialogueQueue(buildFarewellLines());
              setDialogueIdx(0);
              setDialoguePurpose('farewell');
              setState('PERSONALIZED_DIALOGUE');
            }}
          />
        )}

        {state === 'SEND_GIFT_FLOW' && (
          <SendGiftFlow
            isAuthenticated={auth.authenticated}
            onRequireAuth={() => setAuthModalOpen(true)}
            onCancel={handleReturnToMenu}
            onComplete={() => {
              setDialogueQueue(SEND_GIFT_FAREWELL_LINES);
              setDialogueIdx(0);
              setDialoguePurpose('send_farewell');
              setState('SEND_GIFT_INTRO');
            }}
          />
        )}

        {state === 'MY_GIFTS' && (
          <MyGiftsRoom
            isAuthenticated={auth.authenticated}
            onRequireAuth={() => setAuthModalOpen(true)}
            onClose={handleReturnToMenu}
            onSendGift={() => {
              audio.playIndoor(1200);
              void sceneRef.current?.transitionToCabinImmediate().then(() => setState('SEND_GIFT_FLOW'));
            }}
            onOpenGift={(gift) => {
              setCameFromMyGifts(true);
              setActiveGift(gift);
              setRecipient((prev) => prev ?? {
                id: auth.profile?.id ?? gift.recipientId,
                displayName: auth.profile?.displayName ?? 'Friend',
                fullName: auth.profile?.displayName ?? 'Friend',
                santaDialogue: [],
                gifts: [gift],
                letter: { greeting: '', paragraphs: [], signature: '' },
              });
              setState('GIFT_REVEAL');
            }}
          />
        )}

        {state === 'ENDING' && recipient && (
          <EndingOverlay
            recipient={recipient}
            onRevisitGift={() => {
              audio.playIndoor(1200);
              void sceneRef.current?.transitionToCabinImmediate().then(() => setState('GIFT_TREE'));
            }}
            onReadLetter={() => {
              audio.playIndoor(1200);
              void sceneRef.current?.transitionToCabinImmediate().then(() => setState('LETTER'));
            }}
            onReplayCutscene={handleReplayCutscene}
            onReturnToMenu={handleReturnToMenu}
          />
        )}
      </div>

      {authModalOpen && (
        <AuthModal
          mode={auth.mode}
          onClose={() => {
            setAuthModalOpen(false);
            setPendingClaimAfterAuth(false);
          }}
          onSuccess={() => {
            setAuthModalOpen(false);
            void refreshAuth().then(() => {
              if (pendingClaimAfterAuth && recipient?.inviteToken) {
                setPendingClaimAfterAuth(false);
                void performClaim(recipient.inviteToken);
              } else if (state === 'NAME_INPUT' && verifyMeta) {
                void verifyRecipient({ mode: 'self' }).then((res) => {
                  if (res.found && !('ambiguous' in res) && !res.requiresVerification) {
                    proceedWithRecipient(res.recipient);
                  }
                });
              }
            });
          }}
        />
      )}

      {optionsOpen && (
        <OptionsModal
          preferences={preferences}
          onUpdate={updatePreference}
          onClose={() => setOptionsOpen(false)}
          onReplayCutscene={handleReplayCutscene}
          onReturnToMenu={handleReturnToMenu}
          showReturnToMenu={state !== 'MAIN_MENU'}
        />
      )}

      {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}

      {claimToast && (
        <div
          className="pixel-frame warm"
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 60,
            padding: '12px 22px',
            fontFamily: 'var(--font-pixel)',
            color: 'var(--warm-cabin-light)',
          }}
          role="status"
        >
          {claimToast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  if (window.location.pathname.startsWith('/admin')) {
    return (
      <Suspense
        fallback={
          <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#101522', color: '#e8ba7c' }}>
            Opening Santa&apos;s Workshop...
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    );
  }
  return <WrapUpExperience />;
}
