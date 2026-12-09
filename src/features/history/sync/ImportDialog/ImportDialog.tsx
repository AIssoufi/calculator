import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { Avatar } from '../../../../components/Avatar';
import { useBackdropClose } from '../../../../hooks/useBackdropClose';
import { selectAccountUser } from '../../../account/accountSlice';
import type { AccountUser } from '../../../account/types';
import { historyImportClosed } from '../../viewSlice';
import { IMPORT_OFFERED_STORAGE_KEY } from '../constants';
import type { ImportOffer, ImportResult } from '../start';
import { IMPORT_DIALOG_LABEL } from './constants';
import { ImportBusy } from './ImportBusy';
import { ImportDone } from './ImportDone';
import { ImportQuestion } from './ImportQuestion';
import type { ImportApi, ImportStep } from './types';
import { getWelcome } from './utils';
import '../../../../styles/banners.css';
import '../../../../styles/buttons.css';
import '../../../../styles/loading.css';
import './ImportDialog.css';

/** Nothing added yet, before the import ends. */
const NOTHING_ADDED: ImportResult = { entryCount: 0, noteCount: 0, isPending: false };

/**
 * Loads what the dialog calls of the sync from the chunk where the sync runs, which the page
 * loaded already: importing the sync here would make the bundler split it into a chunk of its own,
 * and the modules it shares with the main script with it, over the budget of the first page.
 */
const loadImportApi = (): Promise<ImportApi> => import('../../../account/api');

/** The sync loaded, and what the import offers. */
interface LoadedImport {
  /** What the dialog calls of the sync. */
  api: ImportApi;
  /** What the import offers, read once the sync loaded. */
  offer: ImportOffer;
}

/** Props of {@link ImportDialogContent}. */
interface ImportDialogContentProps {
  /** The signed-in user, whom the dialog welcomes: required, since the dialog shows for a user. */
  user: AccountUser;
  /** Loads what the dialog calls of the sync: required, {@link ImportDialog} gives its default. */
  loadApi: () => Promise<ImportApi>;
}

/**
 * Renders the dialog of the import for a signed-in user, once the sync loaded: the welcome, then
 * the step of the import. It closes at once when the device holds nothing to import, or when the
 * sync does not load, and while it asks, when another tab of the browser answered the import.
 */
function ImportDialogContent({ user, loadApi }: ImportDialogContentProps) {
  const dispatch = useAppDispatch();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [loaded, setLoaded] = useState<LoadedImport | null>(null);
  const [step, setStep] = useState<ImportStep>('ask');
  const [added, setAdded] = useState<ImportResult>(NOTHING_ADDED);
  const hasNothingToOffer = loaded !== null && loaded.offer.entryCount === 0;

  const close = () => {
    dispatch(historyImportClosed());
  };

  const backdropHandlers = useBackdropClose({ onClose: close });

  useEffect(() => {
    let isCurrent = true;

    loadApi().then(
      api => {
        if (isCurrent) {
          setLoaded({ api, offer: api.readImportOffer() });
        }
      },
      () => {
        if (isCurrent) {
          dispatch(historyImportClosed());
        }
      }
    );

    return () => {
      isCurrent = false;
    };
  }, [dispatch, loadApi]);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [loaded]);

  useEffect(() => {
    if (hasNothingToOffer) {
      dispatch(historyImportClosed());
    }
  }, [dispatch, hasNothingToOffer]);

  // Another tab of the browser answered the import, such as the tab that signed in when this one
  // followed it (#324): the question goes away here too, while it was still asked.
  useEffect(() => {
    if (step !== 'ask') {
      return;
    }

    const closeOnAnswer = (event: StorageEvent) => {
      const isAnsweredElsewhere =
        event.key === IMPORT_OFFERED_STORAGE_KEY && event.newValue !== null;

      if (isAnsweredElsewhere) {
        dispatch(historyImportClosed());
      }
    };

    window.addEventListener('storage', closeOnAnswer);

    return () => {
      window.removeEventListener('storage', closeOnAnswer);
    };
  }, [dispatch, step]);

  // The button pressed goes away with its step: the dialog keeps the focus while the import runs.
  useEffect(() => {
    if (step === 'busy') {
      dialogRef.current?.focus();
    }
  }, [step]);

  const cancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  if (loaded === null || hasNothingToOffer) {
    return null;
  }

  const { api, offer } = loaded;

  const confirm = () => {
    setStep('busy');
    // An import that fails before its end leaves its calculations in the queue: the dialog closes.
    void api.importDeviceHistory().then(counts => {
      setAdded(counts);
      setStep('done');
    }, close);
  };

  const decline = () => {
    api.declineImport();
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="e-modal history-import"
      aria-label={IMPORT_DIALOG_LABEL}
      aria-describedby={titleId}
      tabIndex={-1}
      onCancel={cancel}
      onPointerDown={backdropHandlers.onPointerDown}
      onClick={backdropHandlers.onClick}
    >
      <div className="history-import__header">
        <Avatar name={user.name} size="target" isSelf isDecorative />
        <div>
          <h2 id={titleId} className="history-import__title">
            {getWelcome(user)}
          </h2>
          <p className="history-import__email">{user.email}</p>
        </div>
      </div>
      {step === 'ask' && <ImportQuestion offer={offer} onConfirm={confirm} onDecline={decline} />}
      {step === 'busy' && <ImportBusy entryCount={offer.entryCount} />}
      {step === 'done' && <ImportDone added={added} onClose={close} />}
    </dialog>
  );
}

/** Props of {@link ImportDialog}. */
interface ImportDialogProps {
  /**
   * Loads what the dialog calls of the sync. @default `import('../../../account/api')`, the chunk
   * where the sync runs
   */
  loadApi?: () => Promise<ImportApi>;
}

/**
 * Renders the import of the history of the device at the first sign-in (Import mockup): a modal
 * dialog that welcomes the user, offers the calculations of the device with « Ajouter à mon
 * compte » or « Ne pas importer », shows the import that runs, then what it added. The focus starts
 * on « Ajouter à mon compte », the first control. Escape or a press beside it closes it without
 * deciding, so the next start of the sync offers the import again. Renders nothing once the
 * session ends. Must be rendered inside a react-redux `<Provider>`, while the sync of the account
 * history runs.
 */
export function ImportDialog({ loadApi = loadImportApi }: ImportDialogProps) {
  const user = useAppSelector(selectAccountUser);

  return user ? <ImportDialogContent user={user} loadApi={loadApi} /> : null;
}
