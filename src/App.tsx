import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CreditsModal } from './components/CreditsModal';
import { DialogueBox } from './components/DialogueBox';
import { EndingOverlay } from './components/EndingOverlay';
import { GiftRevealOverlay } from './components/GiftRevealOverlay';
import { LetterOverlay } from './components/LetterOverlay';
import { MainMenu } from './components/MainMenu';
import { NameInputOverlay } from './components/NameInputOverlay';
import { OptionsModal } from './components/OptionsModal';
import { SkipCue } from './components/SkipCue';
import { StageCanvas } from './components/StageCanvas';
import { useAudio } from './hooks/useAudio';
import { usePreferences } from './hooks/usePreferences';
import type { SceneManager } from './scenes/SceneManager';
import { markGiftOpened, verifyRecipient } from './services/recipientApi';
import {
  ARRIVAL_LINE,
  buildFarewellLines,
  buildGenericRecipient,
  buildPersonalizedLines,
  PIN_PROMPT_LINE,
  SANTA_INTRO_LINES,
  UNKNOWN_VISITOR_LINES,
} from './systems/narrativeMachine';
import type { DialogueLine, NarrativeState } from './types/narrative';
import type { PublicRecipientPayload } from './types/recipient';

// Lazy-load /admin so workshop code stays isolated from the visitor bundle
const AdminApp = React.lazy(() => import('./admin/AdminApp'));

function WrapUpExperience() {
  const { preferences, updatePreference } = usePreferences();
  const { audio } = useAudio(preferences);
  const sceneRef = useRef<SceneManager | null>(null);

  const [state, setState] = useState<NarrativeState>('MAIN_MENU');
  const [menuExiting, setMenuExiting] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [mutedQuick, setMutedQuick] = useState(false);

  // Active dialogue script & index
  const [dialogueQueue, setDialogueQueue] = useState<DialogueLine[]>([]);
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [dialoguePurpose, setDialoguePurpose] = useState<
    'intro' | 'arrival' | 'unknown' | 'pin_prompt' | 'personalized' | 'farewell' | null
  >(null);

  // Recipient & verification state
  const [recipient, setRecipient] = useState<PublicRecipientPayload | null>(null);
  const [enteredName, setEnteredName] = useState('');
  const [pendingPinName, setPendingPinName] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [unknownAttempts, setUnknownAttempts] = useState(0);
  const [revisitingGift, setRevisitingGift] = useState(false);

  // Check URL for private ?invite=<token> or admin ?preview=<id>
  const urlParams = new URLSearchParams(window.location.search);
  const inviteTokenRef = useRef(urlParams.get('invite') || '');
  const previewIdRef = useRef(urlParams.get('preview') || '');

  const currentLine = dialogueQueue[dialogueIdx] ?? null;

  // Keep Santa's expression synchronized with the active line
  useEffect(() => {
    if (currentLine?.expression) {
      sceneRef.current?.setSantaExpression(currentLine.expression);
    }
    if (currentLine?.sfx) {
      audio.playSfx(currentLine.sfx);
    }
  }, [currentLine, audio]);

  const handleStageReady = useCallback(
    (manager: SceneManager) => {
      sceneRef.current = manager;
      if (previewIdRef.current) {
        // Immediate preview inside cabin for admin testing
        void verifyRecipient({ previewId: previewIdRef.current }).then((res) => {
          if (res.found && !res.requiresPin) {
            setRecipient(res.recipient);
            void manager.transitionToCabinImmediate().then(() => {
              audio.playIndoor(1200);
              setDialogueQueue(buildPersonalizedLines(res.recipient));
              setDialogueIdx(0);
              setDialoguePurpose('personalized');
              setState('PERSONALIZED_DIALOGUE');
            });
          }
        });
      }
    },
    [audio],
  );

  const beginArrivalSequence = useCallback(() => {
    setState('ARRIVAL');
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
        setState('ENTERING_CABIN');
      },
      onEntered: () => {
        audio.playIndoor(2200);
        void sceneRef.current?.transitionToCabin().then(() => {
          audio.playSfx('floor_creak');
          setDialogueQueue(SANTA_INTRO_LINES);
          setDialogueIdx(0);
          setDialoguePurpose('intro');
          setState('SANTA_INTRO');
        });
      },
    });
  }, [audio]);

  const handleStart = () => {
    audio.unlock();
    audio.playSfx('menu_select');
    audio.playOutdoor(1600);
    setMenuExiting(true);

    window.setTimeout(() => {
      setMenuExiting(false);
      setState('WALKING');
      sceneRef.current?.playWalk({
        skipImmediate: preferences.skipCinematics,
        onFootstep: () => audio.playSfx('footstep_snow'),
        onComplete: beginArrivalSequence,
      });
    }, 680);
  };

  const handleSkipWalk = () => {
    audio.playSfx('menu_hover');
    sceneRef.current?.skipWalk(beginArrivalSequence);
  };

  const handleReturnToMenu = () => {
    audio.playOutdoor(1200);
    sceneRef.current?.resetToMenu();
    setDialogueQueue([]);
    setDialoguePurpose(null);
    setRecipient(null);
    setPendingPinName(null);
    setVerifyError(null);
    setUnknownAttempts(0);
    setEnteredName('');
    setRevisitingGift(false);
    setState('MAIN_MENU');
  };

  const proceedWithRecipient = useCallback(
    (payload: PublicRecipientPayload) => {
      setRecipient(payload);
      setPendingPinName(null);
      setVerifyError(null);
      setDialogueQueue(buildPersonalizedLines(payload));
      setDialogueIdx(0);
      setDialoguePurpose('personalized');
      setState('PERSONALIZED_DIALOGUE');
    },
    [],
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
      // If visitor arrived via private ?invite=<token>, verify seamlessly!
      if (inviteTokenRef.current) {
        setState('RECIPIENT_VERIFICATION');
        void verifyRecipient({ inviteToken: inviteTokenRef.current }).then((res) => {
          if (res.found && !res.requiresPin) {
            proceedWithRecipient(res.recipient);
          } else if (res.found && res.requiresPin) {
            setPendingPinName(res.displayName);
            setDialogueQueue([PIN_PROMPT_LINE(res.displayName)]);
            setDialogueIdx(0);
            setDialoguePurpose('pin_prompt');
            setState('NAME_INPUT');
          } else {
            setState('NAME_INPUT');
          }
        });
      } else {
        setState('NAME_INPUT');
      }
    } else if (finished === 'unknown' || finished === 'pin_prompt') {
      setState('NAME_INPUT');
    } else if (finished === 'personalized') {
      audio.playSfx('magic_chime');
      setRevisitingGift(false);
      setState('GIFT_REVEAL');
    } else if (finished === 'farewell') {
      audio.playOutdoor(2400);
      void sceneRef.current?.transitionToEnding().then(() => {
        setState('ENDING');
      });
    }
  };

  const handleNameSubmit = async (name: string) => {
    setEnteredName(name);
    setVerifying(true);
    setVerifyError(null);
    setState('RECIPIENT_VERIFICATION');

    const res = await verifyRecipient({ name });
    setVerifying(false);

    if (res.found) {
      if (res.requiresPin) {
        setPendingPinName(res.displayName);
        setDialogueQueue([PIN_PROMPT_LINE(res.displayName)]);
        setDialogueIdx(0);
        setDialoguePurpose('pin_prompt');
        setState('NAME_INPUT');
        return;
      }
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

  const handlePinSubmit = async (pin: string) => {
    setVerifying(true);
    setVerifyError(null);
    const res = await verifyRecipient({
      name: enteredName || undefined,
      inviteToken: inviteTokenRef.current || undefined,
      pin,
    });
    setVerifying(false);

    if (res.found && !res.requiresPin) {
      proceedWithRecipient(res.recipient);
    } else if (res.found && res.requiresPin && res.pinError) {
      setVerifyError("That seal didn't quite fit. Try again?");
    } else {
      setPendingPinName(null);
      setVerifyError('Santa could not open that parcel just now.');
    }
  };

  const handleContinueAsGuest = (name: string) => {
    const guest = buildGenericRecipient(name);
    proceedWithRecipient(guest);
  };

  const handleToggleQuickMute = () => {
    audio.unlock();
    const nextMuted = !mutedQuick;
    setMutedQuick(nextMuted);
    updatePreference('masterVolume', nextMuted ? 0 : 0.78);
  };

  const showDialogueBox =
    currentLine !== null &&
    (state === 'ARRIVAL' ||
      state === 'SANTA_INTRO' ||
      state === 'PERSONALIZED_DIALOGUE' ||
      (state === 'NAME_INPUT' && (dialoguePurpose === 'unknown' || dialoguePurpose === 'pin_prompt')));

  return (
    <div className="wrapup-root">
      <StageCanvas reducedMotion={preferences.reducedMotion} onReady={handleStageReady} />
      <div className="wrapup-vignette" aria-hidden="true" />

      {/* Quiet corner controls */}
      <button
        type="button"
        className="corner-sound-btn"
        onClick={handleToggleQuickMute}
        aria-label={mutedQuick ? 'Unmute audio' : 'Mute audio'}
      >
        {mutedQuick || preferences.masterVolume === 0 ? 'Sound off' : 'Sound on'}
      </button>

      <div className="wrapup-ui-layer">
        {state === 'MAIN_MENU' && (
          <MainMenu
            exiting={menuExiting}
            hasPrivateInvite={Boolean(inviteTokenRef.current)}
            onStart={handleStart}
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

        {state === 'WALKING' && <SkipCue onSkip={handleSkipWalk} />}

        {showDialogueBox && currentLine && (
          <DialogueBox
            line={currentLine}
            textSpeed={preferences.textSpeed}
            onBlip={() => audio.playSfx('dialogue_blip')}
            onAdvance={handleAdvanceDialogue}
            interactive={state !== 'ARRIVAL'}
            showContinueHint={state !== 'ARRIVAL'}
          />
        )}

        {(state === 'NAME_INPUT' || state === 'RECIPIENT_VERIFICATION') && !showDialogueBox && (
          <NameInputOverlay
            mode={pendingPinName ? 'pin' : 'name'}
            pendingDisplayName={pendingPinName ?? undefined}
            initialValue={enteredName}
            submitting={verifying}
            errorMessage={verifyError}
            unknownAttempts={unknownAttempts}
            onSubmitName={handleNameSubmit}
            onSubmitPin={handlePinSubmit}
            onContinueAsGuest={handleContinueAsGuest}
            onCancelPin={() => {
              setPendingPinName(null);
              setVerifyError(null);
            }}
          />
        )}

        {state === 'GIFT_REVEAL' && recipient && (
          <GiftRevealOverlay
            recipient={recipient}
            alreadyOpened={revisitingGift}
            reducedMotion={preferences.reducedMotion}
            onUnwrapSound={() => audio.playSfx('gift_unwrap')}
            onChimeSound={() => audio.playSfx('magic_chime')}
            onPaperSound={() => audio.playSfx('paper_rustle')}
            onFirstOpened={() => {
              if (!recipient.isGenericFallback) {
                void markGiftOpened(recipient.id, recipient.accessToken);
              }
            }}
            onContinueToLetter={() => {
              setState('LETTER');
            }}
          />
        )}

        {state === 'LETTER' && recipient && (
          <LetterOverlay
            letter={recipient.letter}
            onRevisitGift={() => {
              setRevisitingGift(true);
              setState('GIFT_REVEAL');
            }}
            onContinue={() => {
              audio.playSfx('paper_rustle');
              setDialogueQueue(buildFarewellLines(recipient));
              setDialogueIdx(0);
              setDialoguePurpose('farewell');
              setState('PERSONALIZED_DIALOGUE');
            }}
          />
        )}

        {state === 'ENDING' && recipient && (
          <EndingOverlay
            recipient={recipient}
            onRevisitGift={() => {
              audio.playIndoor(1200);
              void sceneRef.current?.transitionToCabinImmediate().then(() => {
                setRevisitingGift(true);
                setState('GIFT_REVEAL');
              });
            }}
            onReadLetter={() => {
              audio.playIndoor(1200);
              void sceneRef.current?.transitionToCabinImmediate().then(() => {
                setState('LETTER');
              });
            }}
            onReturnToMenu={handleReturnToMenu}
          />
        )}
      </div>

      {optionsOpen && (
        <OptionsModal
          preferences={preferences}
          onUpdate={updatePreference}
          onClose={() => setOptionsOpen(false)}
          onReturnToMenu={handleReturnToMenu}
          showReturnToMenu={state !== 'MAIN_MENU'}
        />
      )}

      {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}
    </div>
  );
}

export default function App() {
  const isAdmin = window.location.pathname.startsWith('/admin');
  if (isAdmin) {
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
