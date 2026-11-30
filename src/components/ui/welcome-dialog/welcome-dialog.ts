// src/components/ui/welcome-dialog/welcome-dialog.ts
// src/components/ui/ticket-welcome/welcome-dialog.ts
import { createElement } from '../../../utils/dom';
import { buildGameLaunchUrl } from '../../../utils/launch-url';
import { createDialogModal } from '../../modal/modal';
import './welcome-dialog.css';

export interface IssuedTicketSummary {
  readonly gameTitle: string;
  readonly gameUrl?: string | null;
  readonly quantity: number;
  readonly primaryToken: string;
  readonly chargedAmountLabel: string;
  readonly remainingBalanceLabel: string;
}

export interface TicketWelcomeDialogCallbacks {
  readonly onOpenProfile: () => void;
  readonly onClose?: () => void;
}

function createMetaRow(label: string, value: string): HTMLDivElement {
  return createElement('div', {
    className: 'welcome-dialog__row',
    children: [
      createElement('span', {
        className: 'welcome-dialog__label',
        text: label,
      }),
      createElement('strong', {
        className: 'welcome-dialog__value',
        text: value,
      }),
    ],
  });
}

export function openWelcomeDialog(
  summary: IssuedTicketSummary,
  callbacks: TicketWelcomeDialogCallbacks,
): void {
  const modal = createDialogModal('Session tickets issued', {
    onClose: () => {
      modal.element.remove();
      callbacks.onClose?.();
    },
  });

  const launchUrl = buildGameLaunchUrl({
    gameUrl: summary.gameUrl,
    token: summary.primaryToken,
  });

  const subtitle = createElement('p', {
    className: 'welcome-dialog__subtitle',
    text: `Ready for ${summary.gameTitle} (${summary.quantity} ${summary.quantity === 1 ? 'ticket' : 'tickets'}).`,
  });

  const details = createElement('div', {
    className: 'welcome-dialog__details',
    children: [
      createMetaRow('Charged', summary.chargedAmountLabel),
      createMetaRow('Remaining balance', summary.remainingBalanceLabel),
      createElement('div', {
        className: 'welcome-dialog__token',
        children: [
          createElement('span', {
            className: 'welcome-dialog__label',
            text: 'JWT session token',
          }),
          createElement('code', {
            className: 'welcome-dialog__code',
            text: summary.primaryToken || 'pending',
          }),
        ],
      }),
    ],
  });

  const playLink = createElement('a', {
    className: 'welcome-dialog__btn welcome-dialog__btn--primary',
    text: summary.gameUrl ? 'Launch game with token' : 'Go to home with token',
    attributes: {
      href: launchUrl,
      ...(summary.gameUrl
        ? {
            target: '_blank',
            rel: 'noopener noreferrer',
          }
        : {}),
    },
    events: {
      click: () => {
        window.setTimeout(() => modal.hide(), 0);
      },
    },
  });

  const profileBtn = createElement('button', {
    className: 'welcome-dialog__btn welcome-dialog__btn--secondary',
    text: 'View tokens in profile',
    attributes: { type: 'button' },
    events: {
      click: () => {
        modal.hide();
        callbacks.onOpenProfile();
      },
    },
  });

  const closeBtn = createElement('button', {
    className: 'welcome-dialog__btn welcome-dialog__btn--ghost',
    text: 'Close',
    attributes: { type: 'button' },
    events: {
      click: () => modal.hide(),
    },
  });

  const actions = createElement('div', {
    className: 'welcome-dialog__actions',
    children: [playLink, profileBtn, closeBtn],
  });

  const body = createElement('div', {
    className: 'welcome-dialog__body',
    children: [subtitle, details, actions],
  });

  modal.content.replaceChildren(body);
  document.body.append(modal.element);
  modal.show();
}
