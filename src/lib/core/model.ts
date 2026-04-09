/**
 * Core data model for the 3D FSM Editor.
 *
 * Spec: docs/3d-fsm-editor-plan.md §三, docs/vending-machine-design.md §2-§4
 */

export type Dimension = 'A_event' | 'B_data' | 'C_time' | 'D_failure';

export const DIMENSIONS: Dimension[] = ['A_event', 'B_data', 'C_time', 'D_failure'];

export interface Position2D {
	x: number;
	y: number;
}

export type StateType = 'initial' | 'normal' | 'final' | 'composite';

export type EmphasisLevel = 'primary' | 'secondary' | 'dimmed';

export interface StateNode {
	id: string;
	label: string;
	layerId: string;
	type: StateType;
	/** Per-dimension layout positions. Phase 1 only uses A_event. */
	projections: Partial<Record<Dimension, Position2D>>;
	/** Per-dimension visual emphasis. Defaults to 'primary' if absent. */
	emphasis?: Partial<Record<Dimension, EmphasisLevel>>;
	/** Free-form metadata (entry condition, exit condition, etc). */
	meta?: Record<string, unknown>;
	/** Composite state → which layer holds its sub-states. */
	childLayerId?: string;
	/** Composite state → which child state ids belong to this composite. */
	childStateIds?: string[];
}

export interface Transition {
	id: string;
	from: string;
	to: string;
	event: string;
	guard?: string;
	actions?: string[];
	/** Per-dimension label override (defaults to `event`). */
	labelByDimension?: Partial<Record<Dimension, string>>;
	/** Which dimensions this transition is visible in. Defaults to all if absent. */
	visibleIn?: Dimension[];
}

export interface Layer {
	id: string;
	name: string;
	/** z-axis position (0 = bottom). */
	depth: number;
	opacity: number;
	visible: boolean;
	states: StateNode[];
	transitions: Transition[];
	parentLayerId?: string;
}

export type CrossEdgeType = 'report-up' | 'command-down' | 'projection';

export interface CrossEdge {
	id: string;
	type: CrossEdgeType;
	fromLayer: string;
	fromState: string;
	toLayer: string;
	toState: string;
	label?: string;
}

export interface ScenarioEvent {
	/** Time offset in milliseconds from scenario start. */
	t: number;
	/** Event name to fire (matches Transition.event). */
	fire: string;
	/** Free-form payload (e.g. { amount: 10, slot: 'A1' }). */
	payload?: Record<string, unknown>;
}

export interface Scenario {
	id: string;
	name: string;
	events: ScenarioEvent[];
}

export interface CameraState {
	position: [number, number, number];
	target: [number, number, number];
	zoom: number;
	activeLayerId?: string | null;
}

export interface FSMProject {
	id: string;
	name: string;
	layers: Layer[];
	crossLayerEdges: CrossEdge[];
	scenarios?: Scenario[];
	camera: CameraState;
}
