import { TextBIcon, TextItalicIcon, ListIcon, ListNumbersIcon } from "@hoalu/icons/phosphor";
import { Button } from "@hoalu/walter/button";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";

import type { Editor } from "@tiptap/react";

export const extensions = [
	StarterKit.configure({
		heading: false,
	}),
	Placeholder.configure({
		placeholder: "",
	}),
];

export function Toolbar({ editor }: { editor: Editor | null }) {
	if (!editor || editor.isDestroyed) {
		return null;
	}

	return (
		<div className="bg-muted/50 flex items-center space-x-1 overflow-hidden rounded-lg rounded-b-none p-1">
			<Button
				variant={editor.isActive("bold") ? "outline" : "ghost"}
				size="icon"
				onClick={() => editor.chain().focus().toggleBold().run()}
				disabled={!editor.can().chain().focus().toggleBold().run()}
				tabIndex={-1}
				type="button"
			>
				<TextBIcon className="h-4 w-4" />
			</Button>
			<Button
				variant={editor.isActive("italic") ? "outline" : "ghost"}
				size="icon"
				onClick={() => editor.chain().focus().toggleItalic().run()}
				disabled={!editor.can().chain().focus().toggleItalic().run()}
				tabIndex={-1}
				type="button"
			>
				<TextItalicIcon className="h-4 w-4" />
			</Button>
			<Button
				variant={editor.isActive("bulletList") ? "outline" : "ghost"}
				size="icon"
				onClick={() => editor.chain().focus().toggleBulletList().run()}
				tabIndex={-1}
				type="button"
			>
				<ListIcon className="h-4 w-4" />
			</Button>
			<Button
				variant={editor.isActive("orderedList") ? "outline" : "ghost"}
				size="icon"
				onClick={() => editor.chain().focus().toggleOrderedList().run()}
				className={editor.isActive("orderedList") ? "is-active" : ""}
				tabIndex={-1}
				type="button"
			>
				<ListNumbersIcon className="h-4 w-4" />
			</Button>
		</div>
	);
}
