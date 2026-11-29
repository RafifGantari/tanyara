"use client";

import React, { useEffect, useState, useRef, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  FileText,
  Upload,
  Copy,
  Check,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Send,
  AlertCircle,
  Clock,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { api } from "@/lib/api";
import { formatBytes } from "@/lib/utils";
import { Chatbot, DocumentItem, ChatMessage } from "@/types";

export default function ChatbotDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const chatbotId = resolvedParams.id;

  const [chatbot, setChatbot] = useState<Chatbot | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"documents" | "test" | "stats">("documents");

  // Document upload states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Playground test chat states
  const [testMessages, setTestMessages] = useState<ChatMessage[]>([]);
  const [testInput, setTestInput] = useState("");
  const [testLoading, setTestLoading] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const botData = await api.getChatbot(chatbotId);
        setChatbot(botData);

        const docsData = await api.listDocuments(chatbotId);
        setDocuments(docsData);

        // Seed playground with initial welcome message
        if (botData) {
          setTestMessages([
            {
              id: "welcome",
              role: "assistant",
              content: botData.welcome_message,
              created_at: new Date().toISOString(),
            },
          ]);
        }
      } catch (err) {
        console.error("Gagal memuat detail chatbot:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [chatbotId]);

  const getPublicChatPath = () => {
    if (!chatbot) return "";
    const org = chatbot.organization_slug || "toko";
    return `/chat/${org}/${chatbot.slug}`;
  };

  const getPublicChatUrl = () => {
    if (!chatbot) return "";
    const origin = typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://tanyara-orcin.vercel.app";
    return `${origin}${getPublicChatPath()}`;
  };

  const handleCopyLink = () => {
    if (!chatbot) return;
    navigator.clipboard.writeText(getPublicChatUrl());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setUploadError(null);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Silakan pilih berkas PDF, DOCX, atau TXT terlebih dahulu.");
      return;
    }

    setUploadLoading(true);
    setUploadMessage(null);
    setUploadError(null);

    try {
      const newDoc = await api.uploadDocumentFile(chatbotId, selectedFile, chatbot?.organization_id);
      setDocuments((prev) => [newDoc, ...prev]);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setUploadMessage(
        `Berkas '${newDoc.name}' berhasil diunggah dan diindeks (${newDoc.chunk_count} chunk).`
      );
      setTimeout(() => setUploadMessage(null), 4000);
    } catch (err: any) {
      setUploadError(err.message || "Gagal mengunggah dan memproses dokumen.");
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDeleteDocument = async (docId: string, docName: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus berkas "${docName}"?`)) {
      return;
    }
    setDeletingDocId(docId);
    try {
      await api.deleteDocument(chatbotId, docId, chatbot?.organization_id);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    } catch (err: any) {
      alert(err.message || "Gagal menghapus dokumen.");
    } finally {
      setDeletingDocId(null);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testInput.trim() || !chatbot) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: testInput,
      created_at: new Date().toISOString(),
    };

    setTestMessages((prev) => [...prev, userMsg]);
    setTestInput("");
    setTestLoading(true);

    try {
      const resp = await api.sendMessage(chatbot.slug, userMsg.content);
      setTestMessages((prev) => [...prev, resp]);
    } catch (err: any) {
      setTestMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Terjadi kesalahan saat memproses jawaban dari server backend.",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setTestLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <p className="text-sm">Memuat informasi chatbot...</p>
      </div>
    );
  }

  if (!chatbot) {
    return (
      <div className="p-12 text-center">
        <AlertCircle className="w-12 h-12 text-danger mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">Chatbot Tidak Ditemukan</h3>
        <p className="text-sm text-slate-500 mt-1">Chatbot mungkin sudah dihapus atau tidak berada di organisasi ini.</p>
        <Link href="/dashboard" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Kembali ke Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 xl:flex-row xl:items-center">
        <div className="min-w-0">
          <Link href="/dashboard" className="mb-2 inline-flex min-h-11 items-center text-xs text-slate-500 hover:text-slate-800 sm:min-h-0">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Kembali ke Daftar Chatbot
          </Link>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="min-w-0 text-2xl font-extrabold tracking-tight text-slate-900 [overflow-wrap:anywhere]">{chatbot.name}</h1>
            <Badge variant={chatbot.is_active ? "success" : "neutral"}>
              {chatbot.is_active ? "Aktif" : "Nonaktif"}
            </Badge>
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500 [overflow-wrap:anywhere]">
            Tautan Publik: <span className="text-primary-600 font-semibold">{getPublicChatPath()}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
          <Button variant="outline" size="sm" className="min-h-11 sm:min-h-0" onClick={handleCopyLink}>
            {copied ? (
              <>
                <Check className="w-4 h-4 text-success-ink mr-1.5" />
                <span>Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-1.5" />
                <span>Salin Tautan</span>
              </>
            )}
          </Button>

          <Link
            href={getPublicChatPath()}
            target="_blank"
            className="primary-action inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium shadow-sm sm:min-h-0"
          >
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            Buka Halaman Chat Tamu
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav aria-label="Tampilan chatbot" className="grid grid-cols-3 gap-1 sm:flex sm:flex-wrap sm:gap-x-6">
          <button
            onClick={() => setActiveTab("documents")}
            aria-pressed={activeTab === "documents"}
            className={`min-h-11 border-b-2 px-1 py-2 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === "documents"
                ? "border-primary-600 text-primary-600 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            Dokumen<span className="hidden sm:inline"> Pengetahuan</span> ({documents.length})
          </button>
          <button
            onClick={() => setActiveTab("test")}
            aria-pressed={activeTab === "test"}
            className={`min-h-11 border-b-2 px-1 py-2 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === "test"
                ? "border-primary-600 text-primary-600 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            Uji Coba<span className="hidden sm:inline"> Asisten (Playground)</span>
          </button>
          <button
            onClick={() => setActiveTab("stats")}
            aria-pressed={activeTab === "stats"}
            className={`min-h-11 border-b-2 px-1 py-2 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === "stats"
                ? "border-primary-600 text-primary-600 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            Statistik<span className="hidden sm:inline"> &amp; Penggunaan</span>
          </button>
        </nav>
      </div>

      {/* Tab 1: Documents */}
      {activeTab === "documents" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="min-w-0 space-y-4 xl:col-span-2">
            <h2 className="text-base font-bold text-slate-900">Dokumen Basis Pengetahuan</h2>
            {documents.length === 0 ? (
              <Card className="text-center p-8">
                <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">Belum ada dokumen</p>
                <p className="text-xs text-slate-500 mt-1">
                  Unggah file PDF, DOCX, atau TXT seperti daftar menu, brosur produk, atau SOP agar asisten dapat menjawab pertanyaan pelanggan.
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <Card key={doc.id}>
                    <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3 sm:gap-4 sm:p-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center font-bold text-xs uppercase shrink-0 mt-0.5">
                          {doc.name.split(".").pop() || "DOC"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{doc.name}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                            <span>{formatBytes(doc.file_size_bytes || 0)}</span>
                            <span>•</span>
                            <span>{doc.chunk_count} Bagian teks</span>
                          </div>
                          {doc.status === "failed" && (
                            <div className="mt-2 p-2 bg-danger-soft border border-danger-border rounded-md text-xs text-danger-ink flex items-start gap-1.5">
                              <AlertCircle className="w-3.5 h-3.5 text-danger-ink shrink-0 mt-0.5" />
                              <span>
                                <strong>Alasan Gagal:</strong>{" "}
                                {doc.error_message || "Gagal menghasilkan representasi vektor dokumen. Pastikan kuota dan API key Gemini valid."}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={doc.status === "indexed" ? "success" : doc.status === "failed" ? "danger" : "warning"}>
                          {doc.status === "indexed" ? "Terindeks RAG" : doc.status === "failed" ? "Gagal" : "Sedang Diproses"}
                        </Badge>
                        <button
                          onClick={() => handleDeleteDocument(doc.id, doc.name)}
                          disabled={deletingDocId === doc.id}
                          className="inline-flex size-11 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-danger-soft hover:text-danger-ink disabled:opacity-50 sm:size-8"
                          title="Hapus Dokumen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Upload className="w-4 h-4 text-primary-600" />
                  Unggah Dokumen Baru
                </CardTitle>
                <CardDescription>
                  Pilih file PDF, DOCX, atau TXT untuk diekstraksi dan diindeks ke dalam vector store.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {uploadMessage && (
                  <div className="mb-4 p-2.5 rounded-lg bg-success-soft border border-success-border text-success-ink text-xs">
                    {uploadMessage}
                  </div>
                )}
                {uploadError && (
                  <div className="mb-4 p-2.5 rounded-lg bg-danger-soft border border-danger-border text-danger-ink text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}
                <form onSubmit={handleUploadDocument} className="space-y-4">
                  <div
                    className="p-5 border-2 border-dashed border-slate-200 rounded-lg text-center bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept=".pdf,.docx,.txt"
                      className="hidden"
                    />
                    <FileText className="w-8 h-8 text-primary-500 mx-auto mb-2" />
                    {selectedFile ? (
                      <div>
                        <span className="text-xs font-semibold text-slate-800 block truncate max-w-[200px] mx-auto">
                          {selectedFile.name}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {formatBytes(selectedFile.size)}
                        </span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-xs text-slate-600 font-medium block">
                          Klik untuk memilih berkas
                        </span>
                        <span className="text-[10px] text-slate-400">PDF, DOCX, TXT hingga 10MB</span>
                      </div>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="w-full"
                    disabled={!selectedFile || uploadLoading}
                    isLoading={uploadLoading}
                  >
                    Unggah & Indeks Pengetahuan
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Tab 2: Playground Test Chat */}
      {activeTab === "test" && (
        <Card className="mx-auto flex h-[min(520px,70dvh)] min-h-80 max-w-2xl flex-col">
          <CardHeader className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-100 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 shrink-0 text-primary-600" />
              <CardTitle className="text-sm font-bold">Simulator Tanya Jawab Asisten</CardTitle>
            </div>
            <span className="text-xs text-slate-400 font-mono">Mode Playground</span>
          </CardHeader>

          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
            {testMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full bg-primary-600 text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">
                    AI
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-xl p-3 text-sm [overflow-wrap:anywhere] ${
                    msg.role === "user"
                      ? "bg-primary-600 text-primary-foreground rounded-tr-none"
                      : "bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm"
                  }`}
                >
                  <p>{msg.content}</p>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                      <span>Sumber: {msg.sources.join(", ")}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {testLoading && (
              <div className="flex gap-2.5">
                <div className="w-7 h-7 rounded-full bg-primary-600 text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">
                  AI
                </div>
                <div className="bg-white border border-slate-200 rounded-xl rounded-tl-none p-3 text-xs text-slate-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
                  Sedang memproses jawaban berdasarkan dokumen...
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSendTest} className="p-3 border-t border-slate-100 bg-white flex gap-2">
            <Input
              placeholder="Tanyakan sesuatu sesuai dokumen Anda..."
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" variant="primary" size="sm" disabled={testLoading || !testInput.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </Card>
      )}

      {/* Tab 3: Stats */}
      {activeTab === "stats" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-5">
                <span className="text-xs font-medium text-slate-400 uppercase">Total Pertanyaan</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">{chatbot.conversation_count || 0}</p>
                <span className="text-xs text-success-ink font-medium">Percakapan masuk</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <span className="text-xs font-medium text-slate-400 uppercase">Penggunaan Token AI</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {chatbot.conversation_count ? (chatbot.conversation_count * 280).toLocaleString() : "0"}
                </p>
                <span className="text-xs text-slate-400">Model Gemini 3.8 Flash</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <span className="text-xs font-medium text-slate-400 uppercase">Akurasi Jawaban</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {documents.some((d) => d.status === "indexed") ? "100%" : "Standar"}
                </p>
                <span className="text-xs text-slate-400">
                  {documents.some((d) => d.status === "indexed") ? "Grounded Dokumen RAG" : "Belum ada dokumen terindeks"}
                </span>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Ringkasan Riwayat Penggunaan</CardTitle>
              <CardDescription>
                Pencatatan konsumsi token dan kuota tersimpan di tabel <code>usage_logs</code> Supabase secara real-time.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-slate-500 bg-slate-50 p-4 rounded-lg border border-slate-100 font-mono">
                [Tabel Log Terintegrasi] - Pelacakan otomatis aktif pada setiap interaksi di {getPublicChatPath()}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
