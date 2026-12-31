"use client";

import { useState, useEffect, useCallback } from "react";
import { letterService } from "@/services/letter.service";
import { LetterHistoryRecord } from "@/types/letterTypes";

export function useLetterHistory() {
  const [records, setRecords] = useState<LetterHistoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [letterType, setLetterType] = useState("All");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await letterService.getLetterHistory({
        page,
        limit,
        search: debouncedSearch,
        letterType,
        status,
      });
      setRecords(res.data || []);
      setTotal(res.meta?.total || 0);
      setTotalPages(res.meta?.totalPages || 1);
    } catch (err: any) {
      console.error("Failed to fetch letter history:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load sent letter history."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, debouncedSearch, letterType, status]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return {
    records,
    isLoading,
    error,
    search,
    setSearch,
    letterType,
    setLetterType: (val: string) => {
      setLetterType(val);
      setPage(1);
    },
    status,
    setStatus: (val: string) => {
      setStatus(val);
      setPage(1);
    },
    page,
    setPage,
    limit,
    total,
    totalPages,
    refreshHistory: fetchHistory,
  };
}
