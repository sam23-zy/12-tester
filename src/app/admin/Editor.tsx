"use client";

import { useState } from "react";
import Markdown from "react-markdown";
import { ImagePlaceholder, SafeImage } from "@/components/SafeImage";
import { CATEGORIES } from "@/lib/categories";
import type { Message } from "./AdminApp";
import { type Api, type Article, STATUS_LABEL, errorText, fmtTime, wordCount } from "./api";
import { Icon } from "./icons";
import { AutoBadge, Button, Field, Notice, Panel, ScoreBadge, inputClass } from "./ui";

export function Editor({ api, article, onClose }: { api: Api; article: Article; onClose: (message?: Message) => void }) {
  const initial = {
    title: article.title,
    excerpt: article.excerpt,
    content: article.content,
    category: article.category,
    tags: article.tags.join(", "),
    imageUrl: article.imageUrl ?? "",
    imageCredit: article.imageCredit ?? "",
  };
  const [form, setForm] = useState(initial);
  const [tab, setTab] = useState<"preview" | "write">("preview");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const dirty = (Object.keys(initial) as (keyof typeof initial)[]).some((k) => initial[k] !== form[k]);
  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  async function run(label: string, fn: () => Promise<Message | void>) {
    setBusy(label);
    setError("");
    try {
      const msg = await fn();
      if (msg) onClose(msg);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  const save = () =>
    api(`/articles/${article.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: form.title,
        excerpt: form.excerpt,
        content: form.content,
        category: form.category,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        imageUrl: form.imageUrl.trim() || null,
        imageCredit: form.imageCredit.trim() || null,
      }),
    });

  const publish = () =>
    run("publish", async () => {
      if (dirty) await save();
      await api(`/articles/${article.id}/publish`, { method: "POST" });
      return { text: `Terbit: ${form.title}`, tone: "good" };
    });
  const saveOnly = () =>
    run("save", async () => {
      await save();
      return { text: "Perubahan disimpan.", tone: "good" };
    });
  const unpublish = () =>
    run("unpublish", async () => {
      await api(`/articles/${article.id}/unpublish`, { method: "POST" });
      return { text: "Artikel ditarik dari website dan jadi draft." };
    });
  const reject = () =>
    run("reject", async () => {
      await api(`/articles/${article.id}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason: reason.trim() || undefined }),
      });
      return { text: "Artikel ditolak." };
    });
  const remove = () =>
    window.confirm("Hapus artikel ini permanen?") &&
    run("delete", async () => {
      await api(`/articles/${article.id}`, { method: "DELETE" });
      return { text: "Artikel dihapus." };
    });

  async function upload(file: File) {
    await run("upload", async () => {
      const body = new FormData();
      body.append("file", file);
      const { url } = await api<{ url: string }>("/upload", { method: "POST", body });
      setForm((f) => ({ ...f, imageUrl: url, imageCredit: "" }));
    });
  }

  function back() {
    if (dirty && !window.confirm("Perubahan belum disimpan. Tetap kembali?")) return;
    onClose();
  }

  const isPublished = article.status === "published";
  const words = wordCount(form.content);

  const primary = (
    <>
      {!isPublished ? (
        <Button variant="good" disabled={!!busy} onClick={publish} className="flex-1 py-2.5">
          <Icon name="check" className="size-4" />
          {busy === "publish" ? "Menerbitkan..." : "Terbitkan"}
        </Button>
      ) : null}
      <Button
        variant={isPublished ? "primary" : "secondary"}
        disabled={!!busy || !dirty}
        onClick={saveOnly}
        className="flex-1 py-2.5"
      >
        {busy === "save" ? "Menyimpan..." : isPublished ? "Simpan perubahan" : "Simpan"}
      </Button>
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" onClick={back} className="-ml-3">
          <Icon name="back" className="size-4" />
          Kembali
        </Button>
        <span className="ml-auto flex items-center gap-2 text-sm text-muted">
          {STATUS_LABEL[article.status]}
          {isPublished && article.publishedBy === "auto" ? <AutoBadge /> : null}
          {dirty ? <span className="rounded-md bg-signal/60 px-1.5 text-xs font-semibold text-ink">Belum disimpan</span> : null}
        </span>
      </div>

      {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        {/* Main text */}
        <Panel className="flex flex-col gap-4">
          <Field label="Judul" hint={`${form.title.length} karakter`}>
            <textarea
              value={form.title}
              onChange={set("title")}
              rows={3}
              className={`${inputClass} font-semiwide resize-none text-lg leading-snug font-bold sm:text-xl`}
            />
          </Field>
          <Field label="Ringkasan" hint="Tampil di bawah judul dan di hasil pencarian.">
            <textarea value={form.excerpt} onChange={set("excerpt")} rows={3} className={inputClass} />
          </Field>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">Isi artikel</span>
              <div role="tablist" className="flex rounded-full bg-[#dde2ea] p-0.5 text-xs font-semibold">
                {(["preview", "write"] as const).map((t) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={`rounded-full px-3 py-1 ${tab === t ? "bg-surface shadow-sm" : "text-muted"}`}
                  >
                    {t === "preview" ? "Pratinjau" : "Tulis"}
                  </button>
                ))}
              </div>
            </div>
            {tab === "preview" ? (
              <div className="prose-article rounded-xl border border-line p-4 sm:p-5">
                <Markdown>{form.content}</Markdown>
              </div>
            ) : (
              <textarea
                value={form.content}
                onChange={set("content")}
                rows={20}
                className={`${inputClass} font-mono text-sm leading-relaxed`}
              />
            )}
            <span className="text-xs text-muted">{words} kata. Format Markdown: ## untuk subjudul, **tebal**.</span>
          </div>
        </Panel>

        {/* Side column */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24">
          <Panel className="hidden flex-col gap-2 lg:flex">
            <div className="flex gap-2">{primary}</div>
            {isPublished ? (
              <a
                href={`/berita/${article.slug}`}
                target="_blank"
                className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-link hover:underline"
              >
                <Icon name="external" className="size-4" />
                Lihat di website
              </a>
            ) : null}
          </Panel>

          <Panel className="flex flex-col gap-4">
            <Field label="Kategori">
              <select value={form.category} onChange={set("category")} className={inputClass}>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tag" hint="Pisahkan dengan koma.">
              <input value={form.tags} onChange={set("tags")} className={inputClass} />
            </Field>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-line pt-4 text-sm">
              <dt className="text-muted">Skor AI</dt>
              <dd>{article.score ? <ScoreBadge score={article.score} /> : "Tidak ada"}</dd>
              <dt className="text-muted">Dibuat</dt>
              <dd>{fmtTime(article.createdAt)}</dd>
              {article.publishedAt ? (
                <>
                  <dt className="text-muted">Terbit</dt>
                  <dd>{fmtTime(article.publishedAt)}</dd>
                </>
              ) : null}
              <dt className="text-muted">Sumber</dt>
              <dd className="min-w-0">
                {article.sourceUrl ? (
                  <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className="break-words text-link underline">
                    {article.sourceName ?? "Buka"}
                  </a>
                ) : (
                  "Manual"
                )}
              </dd>
            </dl>
          </Panel>

          <Panel className="flex flex-col gap-3">
            <span className="text-sm font-semibold">Gambar</span>
            <div className="aspect-video overflow-hidden rounded-xl">
              {form.imageUrl ? (
                <SafeImage key={form.imageUrl} src={form.imageUrl} alt="Pratinjau gambar" className="size-full object-cover" />
              ) : (
                <ImagePlaceholder className="size-full" label="Belum ada gambar" />
              )}
            </div>
            <input value={form.imageUrl} onChange={set("imageUrl")} placeholder="URL gambar" aria-label="URL gambar" className={inputClass} />
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-ink">
              <Icon name="image" className="size-4" />
              {busy === "upload" ? "Mengupload..." : "Upload gambar"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
              />
            </label>
            <input value={form.imageCredit} onChange={set("imageCredit")} placeholder="Kredit gambar" aria-label="Kredit gambar" className={inputClass} />
          </Panel>

          <Panel className="flex flex-col gap-3">
            <span className="text-sm font-semibold">Tindakan lain</span>
            {isPublished ? (
              <>
                <a
                  href={`/berita/${article.slug}`}
                  target="_blank"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-ink lg:hidden"
                >
                  <Icon name="external" className="size-4" />
                  Lihat di website
                </a>
                <Button disabled={!!busy} onClick={unpublish}>
                  {busy === "unpublish" ? "Menarik..." : "Tarik dari website"}
                </Button>
              </>
            ) : null}
            {article.status !== "rejected" && !isPublished ? (
              rejecting ? (
                <div className="flex flex-col gap-2 rounded-xl bg-[#fdf0f0] p-3">
                  <Field label="Alasan ditolak (opsional)">
                    <input value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} autoFocus />
                  </Field>
                  <div className="flex gap-2">
                    <Button variant="danger" disabled={!!busy} onClick={reject} className="flex-1">
                      {busy === "reject" ? "Menolak..." : "Tolak artikel"}
                    </Button>
                    <Button variant="ghost" onClick={() => setRejecting(false)}>
                      Batal
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="danger" disabled={!!busy} onClick={() => setRejecting(true)}>
                  Tolak
                </Button>
              )
            ) : null}
            <Button variant="ghost" disabled={!!busy} onClick={remove}>
              <Icon name="trash" className="size-4" />
              Hapus permanen
            </Button>
          </Panel>
        </div>
      </div>

      {/* Sticky actions on phones */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        {primary}
      </div>
    </div>
  );
}
