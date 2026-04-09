/**
 * Selection store — tracks which state node is currently selected.
 *
 * Svelte 5 runes-based reactive singleton.
 */

class SelectionStore {
	selectedStateId = $state<string | null>(null);

	select(id: string | null) {
		this.selectedStateId = id;
	}

	toggle(id: string) {
		this.selectedStateId = this.selectedStateId === id ? null : id;
	}

	clear() {
		this.selectedStateId = null;
	}

	isSelected(id: string): boolean {
		return this.selectedStateId === id;
	}
}

export const selection = new SelectionStore();
