"use client";

import {
  Brain,
  Check,
  Copy,
  FileText,
  ListChecks,
  Loader2,
  Send,
  ShieldCheck,
  UploadCloud
} from "lucide-react";
import { DragEvent, FormEvent, useMemo, useState } from "react";

type SummaryResult = {
  summary: string;
  fileName: string;
  pages: number;
  characters: number;
};

const formatter = new Intl.NumberFormat("en");

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [tone, setTone] = useState("executive");
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SummaryResult | null>(null);

  const fileSize = useMemo(() => {
    if (!file) return "";
    return `${(file.size / 1024 / 1024).toFixed(2)} MB`;
  }, [file]);

  function acceptFile(nextFile?: File) {
    setError("");
    setResult(null);
    setCopied(false);

    if (!nextFile) return;

    if (nextFile.type !== "application/pdf") {
      setFile(null);
      setError("Please choose a PDF file.");
      return;
    }

    setFile(nextFile);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    acceptFile(event.dataTransfer.files[0]);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || isLoading) return;

    setIsLoading(true);
    setError("");
    setResult(null);
    setCopied(false);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("tone", tone);

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        body: formData
      });
      const responseText = await response.text();
      const payload = responseText ? JSON.parse(responseText) : {};

      if (!response.ok) {
        throw new Error(payload.error || "Could not summarize this PDF.");
      }

      setResult(payload);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  async function copySummary() {
    if (!result?.summary) return;

    await navigator.clipboard.writeText(result.summary);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Brain size={21} />
          </span>
          <span>AI PDF Summarizer</span>
        </div>
        <span className="status-pill">Powered by Gemini</span>
      </header>

      <section className="hero">
        <div className="intro">
          <p className="eyebrow">Document intelligence</p>
          <h1>Turn dense PDFs into clear summaries.</h1>
          <p className="lede">
            Upload a report, research paper, contract, or guide and get a focused
            Gemini summary with decisions, takeaways, and follow-up points.
          </p>
          <div className="feature-row" aria-label="Capabilities">
            <div className="feature">
              <ListChecks size={19} />
              <span>Choose concise, executive, study, or action style output.</span>
            </div>
            <div className="feature">
              <FileText size={19} />
              <span>Extracts text locally on the server before calling Gemini.</span>
            </div>
            <div className="feature">
              <ShieldCheck size={19} />
              <span>Your Gemini key stays server-side in environment variables.</span>
            </div>
          </div>
        </div>

        <form className="workspace" onSubmit={onSubmit}>
          <label
            className={`dropzone${isDragging ? " dragging" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
          >
            <input
              aria-label="Upload PDF"
              type="file"
              accept="application/pdf"
              onChange={(event) => acceptFile(event.target.files?.[0])}
            />
            <span className="dropzone-content">
              <span className="upload-icon">
                <UploadCloud size={30} />
              </span>
              <span className="drop-title">
                {file ? file.name : "Drop a PDF or browse"}
              </span>
              <span className="drop-note">
                PDFs up to 10 MB work best for quick summaries.
              </span>
            </span>
          </label>

          <div className="controls">
            <label className="select-wrap">
              Style
              <select value={tone} onChange={(event) => setTone(event.target.value)}>
                <option value="executive">Executive brief</option>
                <option value="concise">Concise summary</option>
                <option value="study">Study notes</option>
                <option value="action">Action items</option>
              </select>
            </label>
            <button className="button" type="submit" disabled={!file || isLoading}>
              {isLoading ? <Loader2 className="spin" size={18} /> : <Send size={18} />}
              Summarize
            </button>
          </div>

          {file && (
            <p className="file-line">
              <span>{file.name}</span>
              <span>{fileSize}</span>
            </p>
          )}

          {error && <div className="error">{error}</div>}

          {result && (
            <section className="summary" aria-label="Summary result">
              <div className="summary-header">
              <div>
                  <h2>{result.fileName}</h2>
                  <p className="meta">
                    {result.pages} pages · {formatter.format(result.characters)} extracted
                    characters
                  </p>
                </div>
                <button
                  aria-label="Copy summary"
                  className="icon-button"
                  title="Copy summary"
                  type="button"
                  onClick={copySummary}
                >
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                </button>
              </div>
              <div className="summary-body">{result.summary}</div>
            </section>
          )}
        </form>
      </section>
    </main>
  );
}
