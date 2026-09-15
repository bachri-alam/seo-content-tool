"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableRow } from "@tiptap/extension-table-row";
import { useEffect } from "react";
import { useI18n } from "@/i18n/provider";

interface Props {
  html: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

// H2 and H3 stay as they are; they are the names of the things, not words.
const TOOLS = [
  { key: "h2", isActive: "heading2", run: "heading2" },
  { key: "h3", isActive: "heading3", run: "heading3" },
  { key: "bold", isActive: "bold", run: "bold" },
  { key: "italic", isActive: "italic", run: "italic" },
  { key: "list", isActive: "bulletList", run: "bulletList" },
  { key: "numbered", isActive: "orderedList", run: "orderedList" },
  { key: "quote", isActive: "blockquote", run: "blockquote" },
] as const;

export function RichTextEditor({ html, onChange, placeholder }: Props) {
  const { t } = useI18n();
  const toolLabel = (key: (typeof TOOLS)[number]["key"]): string =>
    key === "h2" ? "H2" : key === "h3" ? "H3" : t.editor.toolbar[key];
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: placeholder ?? "Write here" }),
    ],
    content: html,
    editorProps: { attributes: { class: "doc" } },
    onUpdate: ({ editor: instance }) => onChange(instance.getHTML()),
  });

  // Reload only when the document identity changes, never on every keystroke.
  useEffect(() => {
    if (editor && html !== editor.getHTML()) editor.commands.setContent(html);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  if (!editor) {
    return (
      <div className="card p-6">
        <p className="hint">{t.editor.preparing}</p>
      </div>
    );
  }

  const apply = (run: (typeof TOOLS)[number]["run"]) => {
    const chain = editor.chain().focus();
    switch (run) {
      case "heading2":
        chain.toggleHeading({ level: 2 }).run();
        break;
      case "heading3":
        chain.toggleHeading({ level: 3 }).run();
        break;
      case "bold":
        chain.toggleBold().run();
        break;
      case "italic":
        chain.toggleItalic().run();
        break;
      case "bulletList":
        chain.toggleBulletList().run();
        break;
      case "orderedList":
        chain.toggleOrderedList().run();
        break;
      case "blockquote":
        chain.toggleBlockquote().run();
        break;
    }
  };

  const active = (name: (typeof TOOLS)[number]["isActive"]) =>
    name === "heading2"
      ? editor.isActive("heading", { level: 2 })
      : name === "heading3"
        ? editor.isActive("heading", { level: 3 })
        : editor.isActive(name);

  return (
    <div className="card editor-shell">
      <div className="scroll-x flex items-center gap-1 border-b border-[var(--line)] px-3 py-2">
        {TOOLS.map((tool) => (
          <button
            key={tool.key}
            type="button"
            onClick={() => apply(tool.run)}
            aria-pressed={active(tool.isActive)}
            className={`rounded-[var(--radius-sm)] px-2.5 py-1 text-[13px] ${
              active(tool.isActive)
                ? "bg-[var(--ink)] text-white"
                : "text-[var(--ink-muted)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink)]"
            }`}
          >
            {toolLabel(tool.key)}
          </button>
        ))}
      </div>
      <div className="px-6 py-5">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
