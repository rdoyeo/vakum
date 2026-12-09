import { EditorState, Extension, StateField } from '@codemirror/state';
import { EditorView, Tooltip, showTooltip } from '@codemirror/view';
import { Editor, TFile, editorInfoField, setIcon } from 'obsidian';
import type VakumPlugin from '../main';
import { askInline } from '../commands/ask-inline';
import { openFollowUp } from '../commands/ask-new';

type Action = (plugin: VakumPlugin, editor: Editor, file: TFile) => Promise<void>;

const ACTIONS: { label: string; icon: string; run: Action }[] = [
	{ label: 'Vakum', icon: 'sparkles', run: askInline },
	{ label: 'Vakum New', icon: 'columns-2', run: openFollowUp },
];

/** A small floating bar with the Vakum actions, shown under any non-empty selection. */
export function selectionToolbar(plugin: VakumPlugin): Extension {
	const build = (state: EditorState): readonly Tooltip[] => {
		const range = state.selection.main;
		if (!plugin.settings.showSelectionToolbar || range.empty) return [];
		return [
			{
				pos: range.to,
				above: false,
				strictSide: false,
				arrow: false,
				create: (view) => ({ dom: renderToolbar(plugin, view) }),
			},
		];
	};

	return StateField.define<readonly Tooltip[]>({
		create: build,
		update: (tooltips, tr) =>
			tr.docChanged || tr.selection ? build(tr.state) : tooltips,
		provide: (field) => showTooltip.computeN([field], (state) => state.field(field)),
	});
}

function renderToolbar(plugin: VakumPlugin, view: EditorView): HTMLElement {
	const dom = createDiv({ cls: 'vakum-selection-toolbar' });
	for (const action of ACTIONS) {
		const button = dom.createEl('button', { cls: 'vakum-selection-button' });
		setIcon(button.createSpan({ cls: 'vakum-selection-icon' }), action.icon);
		button.createSpan({ text: action.label });
		// Keep the editor's selection when the button is pressed.
		button.addEventListener('mousedown', (evt) => evt.preventDefault());
		button.addEventListener('click', () => {
			const info = view.state.field(editorInfoField, false);
			if (info?.editor && info.file) {
				void action.run(plugin, info.editor, info.file);
			}
		});
	}
	return dom;
}
