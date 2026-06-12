import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class UiService {
  /**
   * Signal to manage global sidebar open/closed state on mobile.
   * Default is false (hidden on small screens).
   */
  isSidebarOpen = signal<boolean>(false);

  /**
   * Toggle the current sidebar state.
   */
  toggleSidebar() {
    this.isSidebarOpen.update(v => !v);
  }

  /**
   * Explicitly close the sidebar (e.g., when a link is clicked).
   */
  closeSidebar() {
    this.isSidebarOpen.set(false);
  }

  /**
   * Explicitly open the sidebar.
   */
  openSidebar() {
    this.isSidebarOpen.set(true);
  }
}
