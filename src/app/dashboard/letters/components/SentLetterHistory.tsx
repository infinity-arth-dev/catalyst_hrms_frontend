"use client";

import React, { useState } from "react";
import {
  Search,
  Eye,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Mail,
  CheckCircle2,
  AlertCircle,
  FileText,
} from "lucide-react";
import { useLetterHistory } from "@/hooks/letter-hooks/useLetterHistory";
import { DynamicLetterPreviewModal } from "@/components/modals/DynamicLetterPreviewModal";
import { LetterHistoryRecord } from "@/types/letterTypes";

interface SentLetterHistoryProps {
  letterTypes: string[];
  formTypes: string[];
}

export default function SentLetterHistory({


  
  letterTypes,
  formTypes,
}: SentLetterHistoryProps) {
  const {
    records,
    isLoading,
    error,
    search,
    setSearch,
    letterType,
    setLetterType,
    status,
    setStatus,
    page,
    setPage,
    total,
    totalPages,
    refreshHistory,
  } = useLetterHistory();

  const [selectedRecord, setSelectedRecord] =
    useState<LetterHistoryRecord | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const allTypes = [...letterTypes, ...formTypes];

  const handleOpenPreview = (record: LetterHistoryRecord) => {
    setSelectedRecord(record);
    setIsPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setIsPreviewOpen(false);
    setSelectedRecord(null);
  };

  const handleResendSuccess = () => {
    setIsPreviewOpen(false);
    setSelectedRecord(null);
    refreshHistory();
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, employee code, subject..."
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-green"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={letterType}
            onChange={(e) => setLetterType(e.target.value)}
            className="px-3.5 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-green cursor-pointer"
          >
            <option value="All">All Letter / Form Types</option>
            {allTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3.5 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-green cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Sent">Sent</option>
            <option value="Failed">Failed</option>
          </select>

          <button
            type="button"
            onClick={refreshHistory}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh History"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Table Area */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-sm text-gray-400 dark:text-gray-500 font-medium">
          Loading sent letter history...
        </div>
      ) : error ? (
        <div className="flex items-center justify-center py-16 text-sm text-red-500 font-medium">
          {error}
        </div>
      ) : records.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
          <Mail className="w-10 h-10 text-gray-300 dark:text-gray-600" />
          <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">
            No sent letter history found.
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            Letters sent via email from this portal will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm text-gray-500 dark:text-gray-400">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold uppercase text-gray-400 tracking-wider">
                  <th className="py-3.5 px-4">Recipient</th>
                  <th className="py-3.5 px-4">Letter Type</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Sent On</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100/60 dark:divide-gray-800/60 font-medium">
                {records.map((record) => {
                  const sentDate = new Date(record.createdAt).toLocaleString(
                    "en-IN",
                    {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  );

                  const hasFormData =
                    record.formData && Object.keys(record.formData).length > 0;

                  return (
                    <tr
                      key={record._id}
                      className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900 dark:text-gray-100">
                            {record.recipientName || "—"}
                          </span>
                          {record.employeeCode && (
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                              {record.employeeCode}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                          {record.recipientEmail}
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300">
                          <FileText className="w-3.5 h-3.5" />
                          {record.letterType}
                        </span>
                      </td>

                      <td className="py-4 px-4 max-w-xs">
                        <div
                          className="text-gray-700 dark:text-gray-300 line-clamp-1"
                          title={record.subject}
                        >
                          {record.subject}
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-xs text-gray-600 dark:text-gray-300">
                        {sentDate}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            record.status === "Sent"
                              ? "bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400"
                              : "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                          }`}
                          title={record.errorMessage || undefined}
                        >
                          {record.status === "Sent" ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5" />
                          )}
                          {record.status}
                        </span>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-right">
                        {hasFormData ? (
                          <button
                            type="button"
                            onClick={() => handleOpenPreview(record)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-blue/10 text-brand-blue hover:bg-brand-blue/20 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View / PDF</span>
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400 italic">
                            No template data
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
            <div>
              Showing page <strong className="text-gray-800 dark:text-gray-200">{page}</strong> of{" "}
              <strong className="text-gray-800 dark:text-gray-200">{totalPages}</strong> ({total} total records)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                type="button"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Re-render letter from saved JSON formData on-the-fly */}
      {selectedRecord && (
        <DynamicLetterPreviewModal
          isOpen={isPreviewOpen}
          onClose={handleClosePreview}
          onSuccess={handleResendSuccess}
          data={selectedRecord.formData}
          selectedLetter={selectedRecord.letterType}
          historyDefaults={{
            recipientEmail: selectedRecord.recipientEmail,
            subject: selectedRecord.subject,
            message: selectedRecord.message,
          }}
        />
      )}
    </div>
  );
}
