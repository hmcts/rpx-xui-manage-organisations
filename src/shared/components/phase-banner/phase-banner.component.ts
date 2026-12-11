import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-phase-banner',
  templateUrl: './phase-banner.component.html',
  styleUrls: ['./phase-banner.component.scss'],
  standalone: false
})
export class PhaseBannerComponent {
  // Note: This component is not currently being used
  // It is being hardcoded into the header component
  @Input() public type: string;
}
