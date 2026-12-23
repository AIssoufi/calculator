import {
  type FormEvent,
  type SyntheticEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { useAppDispatch } from '../../../../app/hooks';
import { Icon } from '../../../../components/Icon';
import { useBackdropClose } from '../../../../hooks/useBackdropClose';
import { copyText } from '../../../clipboard/actions';
import { SHARE_ICON_SYMBOL } from '../../../share/constants';
import { LINK_ICON_PATH } from '../../../share/utils/constants';
import { Toast } from '../../../toast/Toast';
import { showToast } from '../../../toast/toastSlice';
import { MAX_NAME_LENGTH } from '../../constants';
import { normalizeName } from '../../protocol';
import type { GuestRole, Participant } from '../../types';
import { findHostName } from '../../utils';
import { DemoLink } from '../DemoLink';
import { focusInviteOpener, takesFocus } from '../inviteFocus';
import {
  CLOSE_ICON_PATH,
  CLOSE_LABEL,
  COPY_LINK,
  DEMO_QUESTION,
  GUEST_ROLE_CHOICES,
  GUEST_ROLE_GROUP_LABEL,
  GUEST_ROLE_LABEL,
  INVITE_TITLE,
  LINK_LABEL,
  NAME_LABEL,
  SHARE_FAILED_TOAST,
  SHARE_LINK_LABEL,
  SHARE_TITLE
} from './constants';
import { EndSession } from './EndSession';
import { ParticipantList } from './ParticipantList';
import {
  canWriteText,
  getInviteTexts,
  isFocusReturnTarget,
  isShareFailure,
  toDraftParticipants
} from './utils';
import './InviteDialog.css';

/** Props of {@link InviteDialog}. */
export interface InviteDialogProps {
  /** The invitation link of the session. Empty by default. */
  link?: string;
  /**
   * Whether this browser hosts the session: its first name, the choice for the guests, « Retirer »
   * and the end of the session; a guest sees the link and the participants only (M12).
   * @default false
   */
  isHost?: boolean;
  /**
   * Whether the session does not exist yet: the host types a first name, which the link needs
   * before it is given out, and the session has nothing to end. @default false
   */
  isDraft?: boolean;
  /**
   * Whether the choices of the host act now; `false` while the connection is lost, which leaves
   * them in place, doing nothing. @default true
   */
  canManage?: boolean;
  /** The participants, in order of arrival. None by default. */
  participants?: readonly Participant[];
  /** Identifier of the participant of this browser. @default null */
  you?: string | null;
  /** What the guests may do. @default 'calculate' */
  guestRole?: GuestRole;
  /**
   * Creates the session with the first name of the host, the first time its link is given out.
   * Returns `false` for a first name that cannot be one, which keeps the link from going out.
   */
  onCreate?: (name: string) => boolean;
  /** Gives the session the first name of the host, changed once the session runs. */
  onRename?: (name: string) => boolean;
  /** « Peuvent calculer » or « Peuvent regarder ». */
  onChooseGuestRole?: (role: GuestRole) => void;
  /** « Retirer » a guest. */
  onRemove?: (participant: Participant) => void;
  /** « Terminer », once confirmed. */
  onEnd?: () => void;
  /** Opens the demonstration, which the dialog offers until the session exists. */
  onOpenDemo?: () => void;
  /** Closes the dialog: « Fermer », Escape, or a press beside it. */
  onClose?: () => void;
}

/**
 * Renders Inviter, the dialog « Calculer à plusieurs » of the Invite mockup. For the host: the
 * field « Votre prénom, vu par les invités », the link with « Copier le lien », « Peuvent
 * calculer » or « Peuvent regarder », the participants with « Retirer » and the free seats, then
 * « Envoyer l'invitation… » where the browser has a share menu, and « Terminer la session pour
 * tout le monde » with its confirmation. Before the session exists, the link goes out only with a
 * first name: « Copier le lien », « Envoyer l'invitation… », Enter in the field or the focus of the
 * link create the session, and without a first name the field is marked invalid and takes the
 * focus; until then, « Voir une démonstration » shows a session to a host with nobody to invite
 * (#414). A guest sees the link, the participants and « Envoyer l'invitation… » only (M12). A modal
 * dialog that keeps the focus, first on the field of the host, or « Fermer » for a guest, whose
 * toasts show inside it; the focus goes back to the button that opened it, or, when that one went
 * away or cannot take it, to the first button of the page that opens Inviter and can. Must be
 * rendered inside a react-redux `<Provider>`.
 */
export function InviteDialog({
  link = '',
  isHost = false,
  isDraft = false,
  canManage = true,
  participants = [],
  you = null,
  guestRole = 'calculate',
  onCreate,
  onRename,
  onChooseGuestRole,
  onRemove,
  onEnd,
  onOpenDemo,
  onClose
}: InviteDialogProps) {
  const dispatch = useAppDispatch();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<Element | null>(null);
  const sessionName = participants.find(participant => participant.id === you)?.name ?? '';
  const [name, setName] = useState(sessionName);
  const [isNameInvalid, setIsNameInvalid] = useState(false);
  const titleId = useId();
  const nameInputId = useId();
  const backdropHandlers = useBackdropClose({ onClose: () => onClose?.() });
  const { description, footnote } = getInviteTexts({
    isHost,
    hostName: findHostName(participants)
  });
  const shownParticipants = isDraft ? toDraftParticipants(name) : participants;
  const shownYou = isDraft ? (shownParticipants[0]?.id ?? null) : you;
  const isLinkLocked = isDraft && normalizeName(name) === null;
  const guestNames = participants
    .filter(participant => !participant.isHost && participant.id !== you)
    .map(participant => participant.name);
  const canCopy = canWriteText(navigator.clipboard);
  const canShare = typeof navigator.share === 'function';

  useLayoutEffect(() => {
    openerRef.current ??= document.activeElement;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
      (isHost ? nameInputRef.current : closeButtonRef.current)?.focus();
    }

    return () => {
      const opener = openerRef.current;
      const hasOpenerTakenFocus = isFocusReturnTarget(opener) && takesFocus(opener);

      if (!hasOpenerTakenFocus) {
        focusInviteOpener(document);
      }
    };
    // The dialog opens once, with the focus where its first render puts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    onClose?.();
  };

  const cancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  /** Creates the session before its link goes out; without a first name, says so on the field. */
  const giveOutLink = (): boolean => {
    if (!isDraft) {
      return true;
    }

    const isCreated = onCreate?.(name) ?? false;

    if (!isCreated) {
      setIsNameInvalid(true);
      nameInputRef.current?.focus();
    }

    return isCreated;
  };

  const commitName = () => {
    if (isDraft) {
      return;
    }

    const isRenamed = onRename?.(name) ?? false;

    if (!isRenamed) {
      setName(sessionName);
    }
  };

  const submitName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isDraft) {
      giveOutLink();
    } else {
      commitName();
    }
  };

  const createOnFocus = () => {
    if (!isLinkLocked) {
      giveOutLink();
    }
  };

  const copyLink = () => {
    if (giveOutLink()) {
      dispatch(copyText({ text: link, message: COPY_LINK.toast }));
    }
  };

  const shareLink = async () => {
    if (!giveOutLink()) {
      return;
    }

    try {
      await navigator.share({ title: SHARE_TITLE, url: link });
    } catch (error) {
      if (isShareFailure(error)) {
        dispatch(showToast({ message: SHARE_FAILED_TOAST, tone: 'error' }));
      }
    }
  };

  const chooseGuestRole = (role: GuestRole) => {
    if (canManage) {
      onChooseGuestRole?.(role);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="e-modal invite"
      aria-labelledby={titleId}
      onCancel={cancel}
      {...backdropHandlers}
    >
      <div className="invite__header">
        <h2 id={titleId} className="invite__title">
          {INVITE_TITLE}
        </h2>
        <button
          ref={closeButtonRef}
          type="button"
          className="e-iconbtn e-iconbtn--ghost"
          aria-label={CLOSE_LABEL}
          onClick={close}
        >
          <Icon path={CLOSE_ICON_PATH} />
        </button>
      </div>
      <p className="invite__text">{description}</p>
      {isDraft && (
        <p className="invite__demo">
          {DEMO_QUESTION}
          <DemoLink onOpen={onOpenDemo} />
        </p>
      )}
      {isHost && (
        <form className="e-field" onSubmit={submitName} noValidate>
          <label className="e-field__label" htmlFor={nameInputId}>
            {NAME_LABEL}
          </label>
          <input
            ref={nameInputRef}
            id={nameInputId}
            className="e-input invite__name-input"
            name="name"
            value={name}
            onChange={event => {
              setName(event.target.value);
              setIsNameInvalid(false);
            }}
            onBlur={commitName}
            maxLength={MAX_NAME_LENGTH}
            autoComplete="given-name"
            enterKeyHint="done"
            aria-invalid={isNameInvalid || undefined}
          />
        </form>
      )}
      <div className="invite__link">
        <label className="invite__link-field">
          <span className="visually-hidden">{LINK_LABEL}</span>
          <input
            className="e-input invite__link-input"
            readOnly
            value={link}
            onFocus={event => {
              event.currentTarget.select();
              createOnFocus();
            }}
          />
        </label>
        {canCopy && (
          <button
            type="button"
            className="e-chip invite__copy"
            aria-disabled={isLinkLocked || undefined}
            onClick={copyLink}
          >
            <Icon path={LINK_ICON_PATH} />
            {COPY_LINK.label}
          </button>
        )}
      </div>
      {isHost && (
        <div className="invite__role">
          <span className="invite__role-label">{GUEST_ROLE_LABEL}</span>
          <div className="e-seg" role="group" aria-label={GUEST_ROLE_GROUP_LABEL}>
            {GUEST_ROLE_CHOICES.map(({ role, label }) => (
              <button
                key={role}
                type="button"
                aria-pressed={guestRole === role}
                aria-disabled={!canManage || undefined}
                onClick={() => chooseGuestRole(role)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <hr className="invite__rule" />
      <ParticipantList
        participants={shownParticipants}
        you={shownYou}
        ownName={isHost ? name : undefined}
        guestRole={guestRole}
        canRemove={isHost}
        isRemoveDisabled={!canManage}
        onRemove={onRemove}
      />
      <div className="invite__actions">
        {canShare && (
          <button
            type="button"
            className="e-btn e-btn--primary"
            aria-disabled={isLinkLocked || undefined}
            onClick={() => void shareLink()}
          >
            <Icon symbol={SHARE_ICON_SYMBOL} />
            {SHARE_LINK_LABEL}
          </button>
        )}
        {isHost && !isDraft && (
          <EndSession guestNames={guestNames} isDisabled={!canManage} onEnd={onEnd} />
        )}
      </div>
      <p className="invite__footnote">{footnote}</p>
      <Toast inSheet />
    </dialog>
  );
}
