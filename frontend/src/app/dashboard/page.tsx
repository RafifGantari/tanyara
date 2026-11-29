"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Plus,
  FileText,
  MessageSquare,
  ExternalLink,
  Copy,
  Check,
  Activity,
  AlertCircle,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { api } from "@/lib/api";
import { Chatbot } from "@/types";

export default function DashboardPage() {
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const list = await api.listChatbots();
        setChatbots(list);
      } catch (err) {
        console.error("Gagal memuat daftar chatbot:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCopyLink = (slug: string, orgSlug?: string) => {
    const origin = typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://tanyara-orcin.vercel.app";
    const store = orgSlug || "toko";
    const url = `${origin}/chat/${store}/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2500);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Dashboard Pemilik Bisnis
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Kelola asisten virtual dan pantau dokumen pengetahuan bisnis Anda.
          </p>
        </div>
        <Link
          href="/dashboard/chatbots/new"
          className="primary-action inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-lg px-4 py-2 text-sm font-medium shadow-sm sm:self-auto"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          Buat Chatbot Baru
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Chatbot</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{chatbots.length}</p>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 sm:size-10">
              <Bot className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Dokumen Terindeks</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {chatbots.reduce((acc, curr) => acc + (curr.document_count || 0), 0)}
              </p>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success-ink sm:size-10">
              <FileText className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Percakapan</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {chatbots.reduce((acc, curr) => acc + (curr.conversation_count || 0), 0)}
              </p>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600 sm:size-10">
              <MessageSquare className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Status Backend</p>
              <p className="text-sm font-semibold text-success-ink mt-1 flex items-center gap-1.5">
                <span className="size-2 shrink-0 rounded-full bg-success animate-pulse" />
                API Berjalan
              </p>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success-ink sm:size-10">
              <Activity className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chatbots List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="text-lg font-bold text-slate-900">Daftar Chatbot Anda</h2>
          <span className="text-xs text-slate-500">Isolasi Organisasi Aktif</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
            <p className="text-sm">Memuat daftar chatbot...</p>
          </div>
        ) : chatbots.length === 0 ? (
          <Card className="p-6 text-center sm:p-12">
            <Bot className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">Belum ada chatbot</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              Mulai buat asisten virtual pertama Anda untuk menjawab pertanyaan pelanggan secara otomatis.
            </p>
            <div className="mt-5">
              <Link href="/dashboard/chatbots/new">
                <Button variant="primary" size="sm">
                  <Plus className="w-4 h-4 mr-1.5" />
                  Buat Chatbot Sekarang
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {chatbots.map((bot) => (
              <Card key={bot.id} className="flex flex-col justify-between hover:border-slate-300 transition-colors">
                <CardHeader className="px-4 pb-4 sm:px-6">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-sm font-bold text-primary-700">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 [overflow-wrap:anywhere]">
                        <CardTitle className="text-base leading-snug">{bot.name}</CardTitle>
                        <span className="block text-xs text-primary-600 font-mono">
                          /chat/{bot.organization_slug || "toko"}/{bot.slug}
                        </span>
                      </div>
                    </div>
                    <Badge className="shrink-0" variant={bot.is_active ? "success" : "neutral"}>
                      {bot.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </div>
                  {bot.description && (
                    <CardDescription className="line-clamp-2 mt-2">
                      {bot.description}
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="px-4 py-2 sm:px-6">
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-400 block">Dokumen:</span>
                      <span className="font-semibold">{bot.document_count || 0} Terindeks</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Percakapan:</span>
                      <span className="font-semibold">{bot.conversation_count || 0} Tamu</span>
                    </div>
                  </div>
                </CardContent>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2 sm:px-6">
                  <button
                    onClick={() => handleCopyLink(bot.slug, bot.organization_slug || undefined)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded px-2 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-primary-600"
                    title="Salin Tautan Publik"
                  >
                    {copiedSlug === bot.slug ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-success-ink" />
                        <span className="text-success-ink">Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Tautan</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/chat/${bot.organization_slug || "toko"}/${bot.slug}`}
                      target="_blank"
                      className="inline-flex size-11 items-center justify-center rounded text-slate-600 hover:bg-white hover:text-slate-900"
                      title="Buka Halaman Chat Publik"
                      aria-label="Buka halaman chat publik"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href={`/dashboard/chatbots/${bot.id}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Kelola
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Feature roadmap note */}
      <div className="rounded-xl p-4 bg-primary-50/60 border border-primary-200/60 text-xs text-primary-800 flex items-start gap-3">
        <HelpCircle className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-semibold">Catatan Tahap Pengembangan (MVP Foundation):</strong>
          <p className="mt-0.5 leading-relaxed">
            Fondasi multi-tenant, antarmuka dashboard, manajemen chatbot, dan chat publik telah aktif. Pipeline indexing pgvector embeddings dan integrasi model Gemini API siap diaktifkan melalui backend environment keys.
          </p>
        </div>
      </div>
    </div>
  );
}
