#!/usr/bin/env python3
"""将网站导出的 body-nature-notes-*.md 中未处理的笔记同步到根目录 INBOX.md。"""
import argparse
import os
import re
import sys


def parse_open_entries(md_text):
    entries = []
    cur = None
    in_done = False
    for raw in md_text.replace("\r\n", "\n").split("\n"):
        if re.match(r"^##\s+已处理", raw):
            if cur is not None:
                entries.append(cur)
                cur = None
            in_done = True
            continue
        if re.match(r"^##\s+", raw):
            if cur is not None:
                entries.append(cur)
                cur = None
            in_done = False
            continue
        if in_done:
            continue
        m = re.match(r"^- \[ \]\s*(.*)$", raw)
        if m:
            if cur is not None:
                entries.append(cur)
            head = m.group(1).strip()
            cur = [raw] if head else None
        elif cur is not None:
            if raw.strip() == "" and len(cur) > 1 and cur[-1] == "":
                continue
            cur.append(raw)
    if cur is not None:
        entries.append(cur)
    cleaned = []
    for block in entries:
        while block and block[-1].strip() == "":
            block.pop()
        if block:
            cleaned.append("\n".join(block))
    return cleaned


def norm_key(block):
    return re.sub(r"\s+", " ", block).strip()


def merge_into_inbox(entries, inbox_text):
    lines = inbox_text.replace("\r\n", "\n").split("\n")
    existing = set()
    cur = None
    for ln in lines:
        if re.match(r"^- \[[ xX]\]\s*", ln):
            if cur is not None:
                existing.add(norm_key("\n".join(cur)))
            cur = [ln]
        elif re.match(r"^##\s+", ln):
            if cur is not None:
                existing.add(norm_key("\n".join(cur)))
                cur = None
        elif cur is not None and not re.match(r"^\s*→", ln):
            cur.append(ln)
    if cur is not None:
        existing.add(norm_key("\n".join(cur)))

    new_blocks = []
    skipped = 0
    for b in entries:
        k = norm_key(b)
        if k in existing or any(k in e or e in k for e in existing if len(e) > 12):
            skipped += 1
        else:
            existing.add(k)
            new_blocks.append(b)

    if not new_blocks:
        return inbox_text, 0, skipped

    out = []
    inserted = False
    i = 0
    while i < len(lines):
        ln = lines[i]
        out.append(ln)
        if not inserted and re.match(r"^##\s+未处理\s*$", ln):
            j = i + 1
            # 跳过紧跟在标题后的空行和空的 `- [ ]` 占位行
            while j < len(lines) and (lines[j].strip() == "" or re.match(r"^- \[ \]\s*$", lines[j])):
                j += 1
            out.append("")
            out.append("\n\n".join(new_blocks))
            if j < len(lines) and lines[j].strip() != "":
                out.append("")
            i = j
            inserted = True
            continue
        i += 1

    if not inserted:
        out.extend(["", "## 未处理", "", "\n\n".join(new_blocks)])

    result = "\n".join(out).rstrip() + "\n"
    return result, len(new_blocks), skipped


def main():
    parser = argparse.ArgumentParser(description="将导出的笔记 Markdown 合并到 INBOX.md 的「未处理」列表")
    parser.add_argument("notes_md", help="从网页端导出的 body-nature-notes-*.md 文件路径")
    parser.add_argument("--inbox", default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "INBOX.md"), help="目标 INBOX.md 路径")
    parser.add_argument("--dry-run", action="store_true", help="仅预览将新增的条目，不写入文件")
    args = parser.parse_args()

    if not os.path.exists(args.notes_md):
        print(f"找不到文件: {args.notes_md}", file=sys.stderr)
        return 1
    if not os.path.exists(args.inbox):
        print(f"找不到 INBOX 文件: {args.inbox}", file=sys.stderr)
        return 1

    notes_text = open(args.notes_md, encoding="utf-8").read()
    inbox_text = open(args.inbox, encoding="utf-8").read()
    entries = parse_open_entries(notes_text)
    if not entries:
        print("没有检测到未处理的笔记条目。")
        return 0

    merged, added, skipped = merge_into_inbox(entries, inbox_text)
    if args.dry_run:
        print(f"[dry-run] 将新增 {added} 条，跳过 {skipped} 条重复。")
        return 0

    if added:
        with open(args.inbox, "w", encoding="utf-8") as f:
            f.write(merged)
    print(f"已同步 {added} 条到 {args.inbox}（跳过 {skipped} 条重复）。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
