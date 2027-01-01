
import { AfterViewChecked, Component, Inject, Input, DOCUMENT,
  ChangeDetectionStrategy
} from '@angular/core';
import { buildIdOrIndexKey } from '../../utils/track-by.util';

interface ErrorSummaryMessage {
  id?: string;
  message: string | string[];
}

/*
  Error Summary component
  State Less component
  @property errorMessages that is array of messages.
  Component is also responsible for scrolling. Up and Down the page when user click on links
*/
@Component({
  selector: 'app-hmcts-error-summary',
  templateUrl: './hmcts-error-summary.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class HmctsErrorSummaryComponent implements AfterViewChecked {
  @Input() public set errorMessages(value: ErrorSummaryMessage[]) {
    this.messages = (value ?? []).flatMap((error) => {
      const message = error.message?.toString();
      return message?.trim() ? [{ ...error, message }] : [];
    });
    this.focusSummary = this.messages.length > 0;
  }

  @Input() public header: string;
  @Input() public showWarningMessage: boolean;

  public messages: { id?: string; message: string }[] = [];
  private focusSummary = false;

  constructor(@Inject(DOCUMENT) private readonly document: Document) {}

  public ngAfterViewChecked(): void {
    if (this.focusSummary) {
      this.focusSummary = false;
      if (!this.showWarningMessage) {
        this.document.getElementById('errorSummary')?.focus();
      }
    }
  }

  public focusError(event: MouseEvent, id: string): void {
    event.preventDefault();
    const target = this.document.getElementById(id);
    const control = target?.querySelector<HTMLElement>('input:not(:disabled), select:not(:disabled), textarea:not(:disabled)');
    (control ?? target)?.focus();
  }

  public hasElement(id: string): boolean {
    return !!id && !!this.document.getElementById(id);
  }

  public errorLink(id: string): string {
    const { pathname, search } = this.document.location;
    return `${pathname}${search}#${encodeURIComponent(id)}`;
  }

  // Stable identity for messages; prefer explicit id, fallback to message text or index (index passed from template)
  public trackByMessage(index: number, msg: any): string | number {
    return buildIdOrIndexKey(index, msg, 'id', 'message', 'text');
  }
}
