import { ButtonComponent, ItemView, Keymap } from 'obsidian';
import type { FollowUpTarget } from '../commands/ask-new';

export const VIEW_TYPE_QUESTION = 'vakum-question';

const MAX_QUOTE_CHARS = 800;

/**
 * The split pane opened by "Vakum New". Once the question is submitted the
 * same pane switches to the new note holding the question and answer.
 */
export class QuestionView extends ItemView {
	getViewType(): string {
		return VIEW_TYPE_QUESTION;
	}

	getDisplayText(): string {
		return 'Vakum New';
	}

	getIcon(): string {
		return 'sparkles';
	}

	async onOpen(): Promise<void> {
		this.contentEl.empty();
		this.contentEl.addClass('vakum-question-view');
		// Only reached after a restart: the selection this pane was for is gone.
		this.contentEl.createEl('p', {
			cls: 'vakum-question-empty',
			text: 'Select text in a note and choose Vakum New to ask a question about it.',
		});
	}

	start(target: FollowUpTarget, onSubmit: (question: string) => Promise<void>): void {
		const { contentEl } = this;
		contentEl.empty();

		contentEl.createDiv({
			cls: 'vakum-question-source',
			text: `Asking about ${target.sourceFile.basename}`,
		});
		const selection = target.selection.trim();
		contentEl.createEl('blockquote', {
			cls: 'vakum-question-quote',
			text:
				selection.length > MAX_QUOTE_CHARS
					? `${selection.slice(0, MAX_QUOTE_CHARS)}…`
					: selection,
		});

		const input = contentEl.createEl('textarea', {
			cls: 'vakum-question-input',
			attr: { placeholder: 'Type your question…', rows: '6' },
		});

		const buttons = contentEl.createDiv({ cls: 'vakum-question-buttons' });
		const submit = async () => {
			const question = input.value.trim();
			if (!question) {
				input.focus();
				return;
			}
			input.disabled = true;
			ask.setDisabled(true).setButtonText('Asking…');
			await onSubmit(question);
		};
		new ButtonComponent(buttons)
			.setButtonText('Cancel')
			.onClick(() => this.leaf.detach());
		const ask = new ButtonComponent(buttons)
			.setButtonText('Ask')
			.setCta()
			.onClick(() => void submit());

		contentEl.createDiv({
			cls: 'vakum-question-hint',
			text: 'Press Mod+Enter to ask.',
		});

		this.registerDomEvent(input, 'keydown', (evt) => {
			if (evt.key === 'Enter' && Keymap.isModEvent(evt)) {
				evt.preventDefault();
				void submit();
			}
		});
		window.setTimeout(() => input.focus(), 0);
	}
}
