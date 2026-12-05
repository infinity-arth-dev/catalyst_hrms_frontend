"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { payrollService, GetPayrollParams } from "@/services/payroll.service";

// ─── STATIC / DYNAMIC 1ST-TO-MONTH-END CYCLE DEFINITIONS ───
export const getMonthCycles = (year: number) =>
    Array.from({ length: 12 }, (_, idx) => {
        const month = idx + 1;
        const monthDate = new Date(year, idx, 1);
        const monthShort = monthDate.toLocaleString("en-US", { month: "short" });
        const lastDay = new Date(year, month, 0).getDate();
        return {
            value: month,
            label: `${monthShort} 1 - ${monthShort} ${lastDay} (${monthShort} Cycle)`,
        };
    });

export const MONTH_CYCLES = getMonthCycles(new Date().getFullYear());

export const getYearOptions = () => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 7 }, (_, i) => currentYear - 5 + i);
};

export function usePayrollDashboard(initialUserId: string) {
    const initialCycle = useMemo(() => {
        const now = new Date();
        return {
            targetMonth: now.getMonth() + 1,
            targetYear: now.getFullYear(),
        };
    }, []);

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const [selectedYear, setSelectedYear] = useState<number>(initialCycle.targetYear);
    const [selectedMonth, setSelectedMonth] = useState<number>(initialCycle.targetMonth);
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [payrolls, setPayrolls] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
    const [isLoading, setIsLoading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // ─── PAYROLL SLIP DRAWER STATE ───
    const [selectedSlip, setSelectedSlip] = useState<any | null>(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    // ─── REIMBURSEMENT DRAWER STATE ───
    const [selectedReimbursements, setSelectedReimbursements] = useState<any[]>([]);
    const [isReimbursementDrawerOpen, setIsReimbursementDrawerOpen] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [isDownloadingSlip, setIsDownloadingSlip] = useState<string | null>(null);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(search);
        }, 500);
        return () => clearTimeout(handler);
    }, [search]);

    const cycleData = useMemo(() => {
        const fromD = new Date(selectedYear, selectedMonth - 1, 1, 0, 0, 0);
        const toD = new Date(selectedYear, selectedMonth, 0, 23, 59, 59);

        const formatYMD = (d: Date) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };

        return {
            startDate: formatYMD(fromD),
            endDate: formatYMD(toD),
            targetMonth: selectedMonth,
            targetYear: selectedYear
        };
    }, [selectedYear, selectedMonth]);

    const monthOptions = useMemo(() => getMonthCycles(selectedYear), [selectedYear]);

    const fetchPayrolls = useCallback(async () => {
        const trimmedSearch = debouncedSearch.trim();
        // setIsLoading(true);
        try {
            const params: GetPayrollParams = {
                page,
                limit,
                status: status || undefined,
                startDate: cycleData.startDate,
                endDate: cycleData.endDate,
                search: trimmedSearch || undefined,
            };

            const response = await payrollService.getPayrollList(params);
            setPayrolls(response.payrolls || []);
            setPagination(response.pagination || { total: 0, totalPages: 1 });
        } catch (error) {
            console.error("Failed to load payroll table records:", error);
        } finally {
            setIsLoading(false);
        }
    }, [page, limit, status, cycleData.startDate, cycleData.endDate, debouncedSearch]);

    useEffect(() => {
        setPage(1);
    }, [status, selectedYear, selectedMonth, debouncedSearch]);

    useEffect(() => {
        fetchPayrolls();
    }, [fetchPayrolls]);

    const handleProcessAll = async () => {
        const confirmRun = window.confirm(
            `Are you sure you want to run batch payroll for the ${cycleData.startDate} to ${cycleData.endDate} cycle?`
        );
        if (!confirmRun) return;

        setIsProcessing(true);
        try {
            const summary = await payrollService.processAllActive(
                cycleData.startDate,
                cycleData.endDate,
                cycleData.targetMonth,
                cycleData.targetYear,
                initialUserId
            );
            alert(`Batch completed! Successful: ${summary.successful}, Failed: ${summary.failed}`);
            fetchPayrolls();
        } catch (error: any) {
            alert(`Processing halted: ${error.message || "Unknown error occurred"}`);
        } finally {
            setIsProcessing(false);
        }
    };

    // ─── DRAWER ACTIONS ───
    const openDrawer = (slip: any) => {
        setSelectedSlip(slip);
        setIsDrawerOpen(true);
    };

    const closeDrawer = () => {
        setIsDrawerOpen(false);
        setTimeout(() => setSelectedSlip(null), 300);
    };

    const openReimbursementDrawer = (reimbursements: any[]) => {
        setSelectedReimbursements(reimbursements || []);
        setIsReimbursementDrawerOpen(true);
    };

    const closeReimbursementDrawer = () => {
        setIsReimbursementDrawerOpen(false);
        setTimeout(() => setSelectedReimbursements([]), 300);
    };

    const handleExportExcel = async () => {
        setIsExporting(true);
        try {
            const blob = await payrollService.exportPayrollExcel(
                cycleData.targetMonth,
                cycleData.targetYear
            );

            const url = window.URL.createObjectURL(new Blob([blob]));
            const link = document.createElement('a');
            link.href = url;

            // Use the exact start and end dates from your cycleData object
            const fileName = `Payroll_Summary_${cycleData.startDate}_to_${cycleData.endDate}.xlsx`;

            link.setAttribute('download', fileName);

            document.body.appendChild(link);
            link.click();
            link.parentNode?.removeChild(link);

        } catch (error) {
            console.error("Failed to export Excel:", error);
            alert("Failed to export Excel. Please try again.");
        } finally {
            setIsExporting(false);
        }
    };

    // Add employeeId as the 3rd parameter
    const handleDownloadSlip = async (payrollId: string, employeeName: string, employeeId: string) => {
        setIsDownloadingSlip(payrollId);
        try {
            // Pass the employeeId to the service
            const blob = await payrollService.downloadSalarySlipPdf(payrollId, employeeId);

            const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;

            const formattedName = employeeName.trim().replace(/\s+/g, '_');
            link.setAttribute('download', `SalarySlip_${formattedName}.pdf`);

            document.body.appendChild(link);
            link.click();
            link.parentNode?.removeChild(link);

        } catch (error) {
            console.error("Failed to download salary slip:", error);
            alert("Failed to download salary slip. Please try again.");
        } finally {
            setIsDownloadingSlip(null);
        }
    };

    return {
        payrolls,
        pagination,
        isLoading,
        isProcessing,
        search,
        setSearch,
        status,
        setStatus,
        page,
        setPage,
        limit,
        setLimit,
        handleProcessAll,
        isExporting,
        handleExportExcel,
        isDownloadingSlip,
        handleDownloadSlip,

        selectedSlip,
        isDrawerOpen,
        openDrawer,
        closeDrawer,

        selectedReimbursements,
        isReimbursementDrawerOpen,
        openReimbursementDrawer,
        closeReimbursementDrawer,

        selectedYear,
        setSelectedYear,
        selectedMonth,
        setSelectedMonth,
        yearOptions: getYearOptions(),
        monthOptions
    };
}