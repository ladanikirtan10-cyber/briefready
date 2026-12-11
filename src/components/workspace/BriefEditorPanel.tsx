"use client";

import React, { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  Copy,
  Download,
  RefreshCw,
  FileCode2,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

interface BriefEditorPanelProps {
  briefHtml: string;
  onChangeBriefHtml: (html: string) => void;
  onRebuildBrief: () => void;
  projectTitle: string;
}

function htmlToPlainTextAndMarkdown(html: string): { text: string; markdown: string } {
  if (typeof document === "undefined") {
    return { text: html, markdown: html };
  }
  const container = document.createElement("div");
  container.innerHTML = html;

  const mdLines: string[] = [];
  const textLines: string[] = [];

  container.childNodes.forEach((node) => {
    const el = node as HTMLElement;
    const tag = el.tagName?.toLowerCase();
    const content = (el.textContent ?? "").trim();
    if (!content) return;

    if (tag === "h1") {
      mdLines.push(`# ${content}`, "");
      textLines.push(content.toUpperCase(), "=".repeat(Math.min(40, content.length)), "");
    } else if (tag === "h2") {
      mdLines.push(`## ${content}`, "");
      textLines.push(content, "-".repeat(Math.min(32, content.length)));
    } else if (tag === "ul") {
      el.querySelectorAll("li").forEach((li) => {
        const liText = (li.textContent ?? "").trim();
        if (liText) {
          mdLines.push(`- ${liText}`);
          textLines.push(`• ${liText}`);
        }
      });
      mdLines.push("");
      textLines.push("");
    } else if (tag === "ol") {
      el.querySelectorAll("li").forEach((li, i) => {
        const liText = (li.textContent ?? "").trim();
        if (liText) {
          mdLines.push(`${i + 1}. ${liText}`);
          textLines.push(`${i + 1}. ${liText}`);
        }
      });
      mdLines.push("");
      textLines.push("");
    } else {
      mdLines.push(content, "");
      textLines.push(content, "");
    }
  });

  return {
    text: textLines.join("\n").trim(),
    markdown: mdLines.join("\n").trim(),
  };
}

export function BriefEditorPanel({
  briefHtml,
  onChangeBriefHtml,
  onRebuildBrief,
  projectTitle,
}: BriefEditorPanelProps) {
  const { toast } = useToast();

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Edit your structured project brief here...",
      }),
    ],
    content: briefHtml,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChangeBriefHtml(ed.getHTML());
    },
  });

  // Sync external rebuilds or new analysis runs into Tiptap without cursor loops
  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() !== briefHtml) {
      editor.commands.setContent(briefHtml, { emitUpdate: false });
    }
  }, [briefHtml, editor]);

  const handleCopy = async (mode: "text" | "markdown") => {
    const currentHtml = editor?.getHTML() ?? briefHtml;
    const { text, markdown } = htmlToPlainTextAndMarkdown(currentHtml);
    const payload = mode === "markdown" ? markdown : text;
    try {
      await navigator.clipboard.writeText(payload);
      toast(
        mode === "markdown"
          ? "Project brief copied as Markdown."
          : "Project brief copied to clipboard."
      );
    } catch {
      toast("Clipboard permission denied — try Export instead.", "warning");
    }
  };

  const handleDownload = (format: "md" | "html") => {
    const currentHtml = editor?.getHTML() ?? briefHtml;
    const slug = projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "project-brief";
    if (format === "md") {
      const { markdown } = htmlToPlainTextAndMarkdown(currentHtml);
      const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-brief.md`;
      a.click();
      URL.revokeObjectURL(url);
      toast("Downloaded Markdown brief (.md).");
    } else {
      const doc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>BriefReady — ${projectTitle}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 780px; margin: 48px auto; padding: 0 24px; color: #161614; line-height: 1.65; }
  h1 { font-size: 1.75rem; border-bottom: 3px solid #FDE047; padding-bottom: 8px; }
  h2 { font-size: 1.15rem; margin-top: 28px; border-bottom: 1px solid #E4DFD4; padding-bottom: 4px; }
  li { margin-bottom: 6px; }
</style>
</head>
<body>${currentHtml}</body>
</html>`;
      const blob = new Blob([doc], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-brief.html`;
      a.click();
      URL.revokeObjectURL(url);
      toast("Exported printable HTML brief (.html).");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#161614]">
            Editable Project Brief
          </h2>
          <p className="text-xs text-[#524E47]">
            Built strictly from confirmed points. Unestablished items say{" "}
            <strong className="text-[#92400E]">&ldquo;To be confirmed.&rdquo;</strong> Edits
            auto-save to your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRebuildBrief}
            title="Sync brief with latest requirement edits"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs font-medium text-[#161614] hover:border-[#161614] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync from Review
          </button>
          <button
            type="button"
            onClick={() => handleCopy("text")}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#FDE047] px-3 py-1.5 text-xs font-semibold text-[#161614] hover:bg-[#FEF08A] transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Brief
          </button>
          <button
            type="button"
            onClick={() => handleCopy("markdown")}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs font-medium text-[#161614] hover:border-[#161614]"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Copy MD
          </button>
          <button
            type="button"
            onClick={() => handleDownload("md")}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#161614] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#292824]"
          >
            <Download className="w-3.5 h-3.5 text-[#FDE047]" />
            Export .md
          </button>
          <button
            type="button"
            onClick={() => handleDownload("html")}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs font-medium text-[#161614] hover:border-[#161614]"
          >
            <Download className="w-3.5 h-3.5" />
            Export .html
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#161614] bg-white overflow-hidden">
        {/* Tiptap Formatting Toolbar */}
        <div
          role="toolbar"
          aria-label="Brief formatting controls"
          className="border-b border-[#E4DFD4] bg-[#FAF8F4] px-3 py-2 flex flex-wrap items-center gap-1"
        >
          {[
            {
              label: "Heading 1",
              icon: Heading1,
              active: editor?.isActive("heading", { level: 1 }),
              action: () => editor?.chain().focus().toggleHeading({ level: 1 }).run(),
            },
            {
              label: "Heading 2",
              icon: Heading2,
              active: editor?.isActive("heading", { level: 2 }),
              action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
            },
            {
              label: "Bold",
              icon: Bold,
              active: editor?.isActive("bold"),
              action: () => editor?.chain().focus().toggleBold().run(),
            },
            {
              label: "Italic",
              icon: Italic,
              active: editor?.isActive("italic"),
              action: () => editor?.chain().focus().toggleItalic().run(),
            },
            {
              label: "Bullet List",
              icon: List,
              active: editor?.isActive("bulletList"),
              action: () => editor?.chain().focus().toggleBulletList().run(),
            },
            {
              label: "Ordered List",
              icon: ListOrdered,
              active: editor?.isActive("orderedList"),
              action: () => editor?.chain().focus().toggleOrderedList().run(),
            },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                aria-label={btn.label}
                title={btn.label}
                onClick={btn.action}
                className={`p-1.5 rounded border text-xs transition-colors ${
                  btn.active
                    ? "border-[#161614] bg-[#FDE047] text-[#161614]"
                    : "border-transparent text-[#524E47] hover:bg-[#EFEAE0] hover:text-[#161614]"
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}

          <div className="h-4 w-px bg-[#E4DFD4] mx-1" />

          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            onClick={() => editor?.chain().focus().undo().run()}
            className="p-1.5 rounded text-[#524E47] hover:bg-[#EFEAE0] hover:text-[#161614]"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo"
            onClick={() => editor?.chain().focus().redo().run()}
            className="p-1.5 rounded text-[#524E47] hover:bg-[#EFEAE0] hover:text-[#161614]"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="tiptap-brief-editor p-5 sm:p-7">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
